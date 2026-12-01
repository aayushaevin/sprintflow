import { Request, Response } from 'express';
import * as projectService from './project.service';

export async function createProject(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const project = await projectService.createProject(orgId, req.user!.userId, req.body);
  res.status(201).json({ project });
}

export async function listProjects(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const includeArchived = req.query.includeArchived === 'true';
  const projects = await projectService.listProjects(orgId, includeArchived);
  res.status(200).json({ projects });
}

export async function getProject(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const project = await projectService.getProjectById(orgId, projectId);
  res.status(200).json({ project });
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const project = await projectService.updateProject(orgId, projectId, req.body);
  res.status(200).json({ project });
}

export async function archiveProject(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const projectId = String(req.params.projectId);
  const project = await projectService.archiveProject(orgId, projectId);
  res.status(200).json({ message: 'Project archived', project });
}