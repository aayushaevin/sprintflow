import { z } from 'zod';

export const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
    .min(2)
    .max(40)
    .optional(),
});

export const addMemberSchema = z.object({
  email: z.string().trim().email('Enter a valid user email').toLowerCase(),
  role: z.enum(['ADMIN', 'MANAGER', 'MEMBER']).default('MEMBER'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MANAGER', 'MEMBER']),
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;