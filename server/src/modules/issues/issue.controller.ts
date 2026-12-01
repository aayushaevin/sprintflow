import { Request, Response } from 'express';
import { listIssuesQuerySchema } from './issue.schema';
import * as issueService from './issue.service';

export async function createIssue(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const issue = await issueService.createIssue(orgId, projectId, req.user!.userId, req.body);
  res.status(201).json({ issue });
}

export async function listIssues(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const query = listIssuesQuerySchema.parse(req.query);
  const result = await issueService.listIssues(orgId, projectId, query);
  res.status(200).json(result);
}

export async function getIssueDetail(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const issueId = String(req.params.issueId);
  const result = await issueService.getIssueDetail(orgId, projectId, issueId);
  res.status(200).json(result);
}

export async function updateIssue(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const issueId = String(req.params.issueId);
  const issue = await issueService.updateIssue(
    orgId,
    projectId,
    issueId,
    req.user!.userId,
    req.body
  );
  res.status(200).json({ issue });
}

export async function moveIssue(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const issueId = String(req.params.issueId);
  const issue = await issueService.moveIssue(
    orgId,
    projectId,
    issueId,
    req.user!.userId,
    req.body
  );
  res.status(200).json({ issue });
}

export async function addComment(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const issueId = String(req.params.issueId);
  const comment = await issueService.addComment(
    orgId,
    projectId,
    issueId,
    req.user!.userId,
    req.body
  );
  res.status(201).json({ comment });
}

export async function deleteIssue(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const issueId = String(req.params.issueId);
  await issueService.deleteIssue(orgId, projectId, issueId);
  res.status(200).json({ message: 'Issue deleted' });
}