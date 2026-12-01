import { Project } from '../../models/Project';
import { AppError } from '../../utils/AppError';
import { CreateProjectInput, UpdateProjectInput } from './project.schema';

export async function createProject(
  orgId: string,
  userId: string,
  input: CreateProjectInput
) {
  const existing = await Project.findOne({ organizationId: orgId, key: input.key });
  if (existing) {
    throw new AppError(`Project key "${input.key}" is already used in this workspace`, 409);
  }

  return Project.create({
    organizationId: orgId,
    name: input.name,
    key: input.key,
    description: input.description,
    createdBy: userId,
  });
}

export async function listProjects(orgId: string, includeArchived = false) {
  const filter: Record<string, unknown> = { organizationId: orgId };
  if (!includeArchived) {
    filter.isArchived = false;
  }

  return Project.find(filter).sort({ createdAt: -1 });
}

export async function getProjectById(orgId: string, projectId: string) {
  const project = await Project.findOne({
    _id: projectId,
    organizationId: orgId,
  });

  if (!project) {
    throw new AppError('Project not found in this workspace', 404);
  }

  return project;
}

export async function updateProject(
  orgId: string,
  projectId: string,
  input: UpdateProjectInput
) {
  const project = await Project.findOneAndUpdate(
    { _id: projectId, organizationId: orgId },
    { $set: input },
    { new: true }
  );

  if (!project) {
    throw new AppError('Project not found in this workspace', 404);
  }

  return project;
}

export async function archiveProject(orgId: string, projectId: string) {
  const project = await Project.findOneAndUpdate(
    { _id: projectId, organizationId: orgId },
    { $set: { isArchived: true } },
    { new: true }
  );

  if (!project) {
    throw new AppError('Project not found in this workspace', 404);
  }

  return project;
}