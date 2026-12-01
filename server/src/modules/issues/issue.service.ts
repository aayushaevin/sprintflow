import mongoose, { Types } from 'mongoose';
import { ActivityLog } from '../../models/ActivityLog';
import { Issue } from '../../models/Issue';
import { Membership } from '../../models/Membership';
import { Project } from '../../models/Project';
import { AppError } from '../../utils/AppError';
import {
  AddCommentInput,
  CreateIssueInput,
  ListIssuesQuery,
  MoveIssueInput,
  UpdateIssueInput,
} from './issue.schema';

async function verifyAssigneeInOrg(orgId: string, assigneeId: string | null | undefined) {
  if (!assigneeId) return;
  if (!mongoose.isValidObjectId(assigneeId)) {
    throw new AppError('Invalid assignee ID', 400);
  }
  const member = await Membership.exists({ organizationId: orgId, userId: assigneeId });
  if (!member) {
    throw new AppError('Assignee must be a member of this workspace', 400);
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createIssue(
  orgId: string,
  projectId: string,
  reporterId: string,
  input: CreateIssueInput
) {
  await verifyAssigneeInOrg(orgId, input.assigneeId);

  // Atomically increment ticket number so keys like ENG-1, ENG-2 never collide
  const project = await Project.findOneAndUpdate(
    { _id: projectId, organizationId: orgId, isArchived: false },
    { $inc: { issueCounter: 1 } },
    { new: true }
  );

  if (!project) {
    throw new AppError('Active project not found in this workspace', 404);
  }

  const issueKey = `${project.key}-${project.issueCounter}`;

  const lastInColumn = await Issue.findOne({ projectId, status: input.status })
    .sort({ order: -1 })
    .select('order');
  const nextOrder = lastInColumn ? lastInColumn.order + 1 : 0;

  const issue = await Issue.create({
    organizationId: orgId,
    projectId,
    issueKey,
    title: input.title,
    description: input.description,
    status: input.status,
    priority: input.priority,
    order: nextOrder,
    assigneeId: input.assigneeId || null,
    reporterId,
  });

  await ActivityLog.create({
    organizationId: orgId,
    projectId,
    issueId: issue._id,
    actorId: reporterId,
    action: 'ISSUE_CREATED',
    metadata: { issueKey, title: issue.title, status: issue.status },
  });

  return Issue.findById(issue._id)
    .populate('assigneeId', 'name email avatarUrl')
    .populate('reporterId', 'name email avatarUrl');
}

export async function listIssues(
  orgId: string,
  projectId: string,
  query: ListIssuesQuery
) {
  const projectExists = await Project.exists({ _id: projectId, organizationId: orgId });
  if (!projectExists) {
    throw new AppError('Project not found in this workspace', 404);
  }

  const filter: Record<string, unknown> = {
    organizationId: orgId,
    projectId,
  };

  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.assigneeId) {
    if (query.assigneeId === 'unassigned') {
      filter.assigneeId = null;
    } else if (mongoose.isValidObjectId(query.assigneeId)) {
      filter.assigneeId = query.assigneeId;
    }
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { issueKey: regex }];
  }

  const skip = (query.page - 1) * query.limit;

  const [issues, total] = await Promise.all([
    Issue.find(filter)
      .sort({ status: 1, order: 1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('assigneeId', 'name email avatarUrl')
      .populate('reporterId', 'name email avatarUrl'),
    Issue.countDocuments(filter),
  ]);

  return {
    issues,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getIssueDetail(orgId: string, projectId: string, issueId: string) {
  const issue = await Issue.findOne({
    _id: issueId,
    projectId,
    organizationId: orgId,
  })
    .populate('assigneeId', 'name email avatarUrl')
    .populate('reporterId', 'name email avatarUrl')
    .populate('comments.authorId', 'name email avatarUrl');

  if (!issue) {
    throw new AppError('Issue not found', 404);
  }

  const activities = await ActivityLog.find({ issueId: issue._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('actorId', 'name email avatarUrl');

  return { issue, activities };
}

export async function updateIssue(
  orgId: string,
  projectId: string,
  issueId: string,
  actorId: string,
  input: UpdateIssueInput
) {
  const issue = await Issue.findOne({
    _id: issueId,
    projectId,
    organizationId: orgId,
  });

  if (!issue) {
    throw new AppError('Issue not found', 404);
  }

  if (input.assigneeId !== undefined) {
    await verifyAssigneeInOrg(orgId, input.assigneeId);
  }

  const logsToCreate: Array<{
    organizationId: Types.ObjectId;
    projectId: Types.ObjectId;
    issueId: Types.ObjectId;
    actorId: Types.ObjectId;
    action: 'STATUS_CHANGED' | 'PRIORITY_CHANGED' | 'ASSIGNEE_CHANGED' | 'ISSUE_UPDATED';
    metadata: Record<string, unknown>;
  }> = [];

  const actorObjId = new Types.ObjectId(actorId);

  if (input.status && input.status !== issue.status) {
    logsToCreate.push({
      organizationId: issue.organizationId,
      projectId: issue.projectId,
      issueId: issue._id,
      actorId: actorObjId,
      action: 'STATUS_CHANGED',
      metadata: { from: issue.status, to: input.status },
    });
    issue.status = input.status;
  }

  if (input.priority && input.priority !== issue.priority) {
    logsToCreate.push({
      organizationId: issue.organizationId,
      projectId: issue.projectId,
      issueId: issue._id,
      actorId: actorObjId,
      action: 'PRIORITY_CHANGED',
      metadata: { from: issue.priority, to: input.priority },
    });
    issue.priority = input.priority;
  }

  if (input.assigneeId !== undefined) {
    const prevAssignee = issue.assigneeId ? issue.assigneeId.toString() : null;
    const nextAssignee = input.assigneeId || null;
    if (prevAssignee !== nextAssignee) {
      logsToCreate.push({
        organizationId: issue.organizationId,
        projectId: issue.projectId,
        issueId: issue._id,
        actorId: actorObjId,
        action: 'ASSIGNEE_CHANGED',
        metadata: { from: prevAssignee, to: nextAssignee },
      });
      issue.assigneeId = nextAssignee ? new Types.ObjectId(nextAssignee) : null;
    }
  }

  let generalEdited = false;
  if (input.title !== undefined && input.title !== issue.title) {
    issue.title = input.title;
    generalEdited = true;
  }
  if (input.description !== undefined && input.description !== issue.description) {
    issue.description = input.description;
    generalEdited = true;
  }

  if (generalEdited && logsToCreate.length === 0) {
    logsToCreate.push({
      organizationId: issue.organizationId,
      projectId: issue.projectId,
      issueId: issue._id,
      actorId: actorObjId,
      action: 'ISSUE_UPDATED',
      metadata: { title: issue.title },
    });
  }

  await issue.save();
  if (logsToCreate.length > 0) {
    await ActivityLog.insertMany(logsToCreate);
  }

  return Issue.findById(issue._id)
    .populate('assigneeId', 'name email avatarUrl')
    .populate('reporterId', 'name email avatarUrl');
}

export async function moveIssue(
  orgId: string,
  projectId: string,
  issueId: string,
  actorId: string,
  input: MoveIssueInput
) {
  const issue = await Issue.findOne({
    _id: issueId,
    projectId,
    organizationId: orgId,
  });

  if (!issue) {
    throw new AppError('Issue not found', 404);
  }

  const oldStatus = issue.status;
  const newStatus = input.status;

  if (oldStatus === newStatus) {
    const siblings = await Issue.find({
      projectId,
      status: oldStatus,
      _id: { $ne: issue._id },
    })
      .sort({ order: 1 })
      .select('_id');

    const targetIndex = Math.min(input.order, siblings.length);
    const orderedIds = siblings.map((s) => s._id);
    orderedIds.splice(targetIndex, 0, issue._id);

    await Issue.bulkWrite(
      orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { order: idx } },
        },
      }))
    );
  } else {
    const [oldColumnSiblings, newColumnSiblings] = await Promise.all([
      Issue.find({ projectId, status: oldStatus, _id: { $ne: issue._id } })
        .sort({ order: 1 })
        .select('_id'),
      Issue.find({ projectId, status: newStatus, _id: { $ne: issue._id } })
        .sort({ order: 1 })
        .select('_id'),
    ]);

    const targetIndex = Math.min(input.order, newColumnSiblings.length);
    const newColumnIds = newColumnSiblings.map((s) => s._id);
    newColumnIds.splice(targetIndex, 0, issue._id);

    const bulkOps = [
      ...oldColumnSiblings.map((doc, idx) => ({
        updateOne: {
          filter: { _id: doc._id },
          update: { $set: { order: idx } },
        },
      })),
      ...newColumnIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { status: newStatus, order: idx } },
        },
      })),
    ];

    await Issue.bulkWrite(bulkOps);

    await ActivityLog.create({
      organizationId: issue.organizationId,
      projectId: issue.projectId,
      issueId: issue._id,
      actorId,
      action: 'STATUS_CHANGED',
      metadata: { from: oldStatus, to: newStatus },
    });
  }

  return Issue.findById(issue._id)
    .populate('assigneeId', 'name email avatarUrl')
    .populate('reporterId', 'name email avatarUrl');
}

export async function addComment(
  orgId: string,
  projectId: string,
  issueId: string,
  actorId: string,
  input: AddCommentInput
) {
  const issue = await Issue.findOneAndUpdate(
    { _id: issueId, projectId, organizationId: orgId },
    {
      $push: {
        comments: {
          authorId: actorId,
          body: input.body,
        },
      },
    },
    { new: true }
  ).populate('comments.authorId', 'name email avatarUrl');

  if (!issue) {
    throw new AppError('Issue not found', 404);
  }

  await ActivityLog.create({
    organizationId: issue.organizationId,
    projectId: issue.projectId,
    issueId: issue._id,
    actorId,
    action: 'COMMENT_ADDED',
    metadata: { preview: input.body.slice(0, 80) },
  });

  const latestComment = issue.comments[issue.comments.length - 1];
  return latestComment;
}

export async function deleteIssue(orgId: string, projectId: string, issueId: string) {
  const deleted = await Issue.findOneAndDelete({
    _id: issueId,
    projectId,
    organizationId: orgId,
  });

  if (!deleted) {
    throw new AppError('Issue not found', 404);
  }

  await ActivityLog.deleteMany({ issueId: deleted._id });
}