import { Membership, OrgRole } from '../../models/Membership';
import { Organization } from '../../models/Organization';
import { User } from '../../models/User';
import { AppError } from '../../utils/AppError';
import { AddMemberInput, CreateOrgInput } from './org.schema';

function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'workspace'}-${suffix}`;
}

export async function createOrganization(userId: string, input: CreateOrgInput) {
  const slug = input.slug || generateSlug(input.name);

  const org = await Organization.create({
    name: input.name,
    slug,
    ownerId: userId,
  });

  await Membership.create({
    userId,
    organizationId: org._id,
    role: 'ADMIN',
  });

  return {
    id: org._id.toString(),
    name: org.name,
    slug: org.slug,
    role: 'ADMIN' as OrgRole,
    createdAt: org.createdAt,
  };
}

export async function listUserOrganizations(userId: string) {
  const memberships = await Membership.find({ userId })
    .populate<{ organizationId: { _id: string; name: string; slug: string; createdAt: Date } }>(
      'organizationId',
      'name slug createdAt'
    )
    .sort({ createdAt: 1 });

  return memberships
    .filter((m) => m.organizationId)
    .map((m) => ({
      id: m.organizationId._id.toString(),
      name: m.organizationId.name,
      slug: m.organizationId.slug,
      role: m.role,
      createdAt: m.organizationId.createdAt,
    }));
}

export async function listOrgMembers(orgId: string) {
  const memberships = await Membership.find({ organizationId: orgId })
    .populate<{ userId: { _id: string; name: string; email: string; avatarUrl?: string } }>(
      'userId',
      'name email avatarUrl'
    )
    .sort({ createdAt: 1 });

  return memberships
    .filter((m) => m.userId)
    .map((m) => ({
      userId: m.userId._id.toString(),
      name: m.userId.name,
      email: m.userId.email,
      avatarUrl: m.userId.avatarUrl ?? null,
      role: m.role,
      joinedAt: m.createdAt,
    }));
}

export async function addMemberByEmail(orgId: string, input: AddMemberInput) {
  const user = await User.findOne({ email: input.email });
  if (!user) {
    throw new AppError('No registered user found with that email', 404);
  }

  const existing = await Membership.findOne({
    userId: user._id,
    organizationId: orgId,
  });
  if (existing) {
    throw new AppError('User is already a member of this workspace', 409);
  }

  const membership = await Membership.create({
    userId: user._id,
    organizationId: orgId,
    role: input.role,
  });

  return {
    userId: user._id.toString(),
    name: user.name,
    email: user.email,
    role: membership.role,
    joinedAt: membership.createdAt,
  };
}

export async function updateMemberRole(orgId: string, targetUserId: string, role: OrgRole) {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new AppError('Workspace not found', 404);
  }

  if (org.ownerId.toString() === targetUserId && role !== 'ADMIN') {
    throw new AppError('Cannot demote the workspace owner', 400);
  }

  const membership = await Membership.findOneAndUpdate(
    { organizationId: orgId, userId: targetUserId },
    { role },
    { new: true }
  );

  if (!membership) {
    throw new AppError('Member not found in this workspace', 404);
  }

  return {
    userId: targetUserId,
    role: membership.role,
  };
}

export async function removeMember(orgId: string, targetUserId: string) {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new AppError('Workspace not found', 404);
  }

  if (org.ownerId.toString() === targetUserId) {
    throw new AppError('Cannot remove the workspace owner', 400);
  }

  const deleted = await Membership.findOneAndDelete({
    organizationId: orgId,
    userId: targetUserId,
  });

  if (!deleted) {
    throw new AppError('Member not found in this workspace', 404);
  }
}