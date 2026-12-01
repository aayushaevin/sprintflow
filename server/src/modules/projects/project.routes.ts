import { Router } from 'express';
import { requireAuth, requireOrgRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as projectController from './project.controller';
import { createProjectSchema, updateProjectSchema } from './project.schema';

export const projectRouter = Router({ mergeParams: true });

projectRouter.use(requireAuth);

projectRouter.get(
  '/',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  projectController.listProjects
);

projectRouter.post(
  '/',
  requireOrgRole(['ADMIN', 'MANAGER']),
  validateBody(createProjectSchema),
  projectController.createProject
);

projectRouter.get(
  '/:projectId',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  projectController.getProject
);

projectRouter.patch(
  '/:projectId',
  requireOrgRole(['ADMIN', 'MANAGER']),
  validateBody(updateProjectSchema),
  projectController.updateProject
);

projectRouter.delete(
  '/:projectId',
  requireOrgRole(['ADMIN']),
  projectController.archiveProject
);