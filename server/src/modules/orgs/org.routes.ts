import { Router } from 'express';
import { requireAuth, requireOrgRole } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validate.middleware';
import * as orgController from './org.controller';
import {
  addMemberSchema,
  createOrgSchema,
  updateMemberRoleSchema,
} from './org.schema';

export const orgRouter = Router();

orgRouter.use(requireAuth);

orgRouter.post('/', validateBody(createOrgSchema), orgController.createOrg);
orgRouter.get('/', orgController.getMyOrgs);

orgRouter.get(
  '/:orgId/members',
  requireOrgRole(['ADMIN', 'MANAGER', 'MEMBER']),
  orgController.getMembers
);

orgRouter.post(
  '/:orgId/members',
  requireOrgRole(['ADMIN', 'MANAGER']),
  validateBody(addMemberSchema),
  orgController.addMember
);

orgRouter.patch(
  '/:orgId/members/:userId',
  requireOrgRole(['ADMIN']),
  validateBody(updateMemberRoleSchema),
  orgController.updateRole
);

orgRouter.delete(
  '/:orgId/members/:userId',
  requireOrgRole(['ADMIN']),
  orgController.removeMember
);