import { Router } from 'express';
import { requireAuth, requireOrgRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as issueController from './issue.controller';
import {
  addCommentSchema,
  createIssueSchema,
  moveIssueSchema,
  updateIssueSchema,
} from './issue.schema';

export const issueRouter = Router({ mergeParams: true });

issueRouter.use(requireAuth);

issueRouter.get(
  '/',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  issueController.listIssues
);

issueRouter.post(
  '/',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  validateBody(createIssueSchema),
  issueController.createIssue
);

issueRouter.get(
  '/:issueId',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  issueController.getIssueDetail
);

issueRouter.patch(
  '/:issueId',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  validateBody(updateIssueSchema),
  issueController.updateIssue
);

issueRouter.patch(
  '/:issueId/move',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  validateBody(moveIssueSchema),
  issueController.moveIssue
);

issueRouter.post(
  '/:issueId/comments',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  validateBody(addCommentSchema),
  issueController.addComment
);

issueRouter.delete(
  '/:issueId',
  requireOrgRole(['ADMIN', 'MANAGER']),
  issueController.deleteIssue
);