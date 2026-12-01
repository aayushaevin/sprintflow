import { Request, Response } from 'express';
import * as orgService from './org.service';

export async function createOrg(req: Request, res: Response): Promise<void> {
  const organization = await orgService.createOrganization(req.user!.userId, req.body);
  res.status(201).json({ organization });
}

export async function getMyOrgs(req: Request, res: Response): Promise<void> {
  const organizations = await orgService.listUserOrganizations(req.user!.userId);
  res.status(200).json({ organizations });
}

export async function getMembers(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const members = await orgService.listOrgMembers(orgId);
  res.status(200).json({ members });
}

export async function addMember(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const member = await orgService.addMemberByEmail(orgId, req.body);
  res.status(201).json({ member });
}

export async function updateRole(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const userId = String(req.params.userId);
  const member = await orgService.updateMemberRole(orgId, userId, req.body.role);
  res.status(200).json({ member });
}

export async function removeMember(req: Request, res: Response): Promise<void> {
  const orgId = String(req.params.orgId);
  const userId = String(req.params.userId);
  await orgService.removeMember(orgId, userId);
  res.status(200).json({ message: 'Member removed from workspace' });
}