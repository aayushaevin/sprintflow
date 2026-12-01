import { z } from 'zod';

const statusEnum = z.enum(['BACKLOG', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']);
const priorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const createIssueSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(140),
  description: z.string().trim().max(5000).optional().default(''),
  status: statusEnum.optional().default('BACKLOG'),
  priority: priorityEnum.optional().default('MEDIUM'),
  assigneeId: z.string().nullable().optional().default(null),
});

export const updateIssueSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(5000).optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  assigneeId: z.string().nullable().optional(),
});

export const moveIssueSchema = z.object({
  status: statusEnum,
  order: z.number().int().min(0),
});

export const addCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
});

export const listIssuesQuerySchema = z.object({
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  assigneeId: z.string().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type CreateIssueInput = z.infer<typeof createIssueSchema>;
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>;
export type MoveIssueInput = z.infer<typeof moveIssueSchema>;
export type AddCommentInput = z.infer<typeof addCommentSchema>;
export type ListIssuesQuery = z.infer<typeof listIssuesQuerySchema>;