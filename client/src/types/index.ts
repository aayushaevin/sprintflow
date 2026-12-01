export type OrgRole = 'ADMIN' | 'MANAGER' | 'MEMBER';
export type IssueStatus = 'BACKLOG' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type IssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  role: OrgRole;
  createdAt: string;
}

export interface OrgMember {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: OrgRole;
  joinedAt: string;
}

export interface Project {
  _id: string;
  organizationId: string;
  name: string;
  key: string;
  description: string;
  issueCounter: number;
  isArchived: boolean;
  createdAt: string;
}

export interface UserSummary {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface IssueComment {
  _id: string;
  authorId: UserSummary;
  body: string;
  createdAt: string;
}

export interface Issue {
  _id: string;
  organizationId: string;
  projectId: string;
  issueKey: string;
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  order: number;
  assigneeId: UserSummary | null;
  reporterId: UserSummary;
  comments: IssueComment[];
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogItem {
  _id: string;
  actorId: UserSummary;
  action:
    | 'ISSUE_CREATED'
    | 'STATUS_CHANGED'
    | 'PRIORITY_CHANGED'
    | 'ASSIGNEE_CHANGED'
    | 'ISSUE_UPDATED'
    | 'COMMENT_ADDED';
  metadata: Record<string, unknown>;
  createdAt: string;
}