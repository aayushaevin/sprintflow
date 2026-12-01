import mongoose, { Schema, Types } from 'mongoose';

export type IssueStatus = 'BACKLOG' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type IssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface IIssueComment {
  _id: Types.ObjectId;
  authorId: Types.ObjectId;
  body: string;
  createdAt: Date;
}

export interface IIssue {
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  issueKey: string;
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  order: number;
  assigneeId?: Types.ObjectId | null;
  reporterId: Types.ObjectId;
  comments: IIssueComment[];
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IIssueComment>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const issueSchema = new Schema<IIssue>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    issueKey: { type: String, required: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: {
      type: String,
      enum: ['BACKLOG', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'],
      default: 'BACKLOG',
    },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'MEDIUM',
    },
    order: { type: Number, default: 0 },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

// Fast Kanban column loading sorted by drag-and-drop position
issueSchema.index({ projectId: 1, status: 1, order: 1 });
// Fast lookup by ticket key inside an org (e.g. ENG-14)
issueSchema.index({ organizationId: 1, issueKey: 1 }, { unique: true });
// Full-text search across title and description
issueSchema.index({ title: 'text', description: 'text' });

export const Issue = mongoose.model<IIssue>('Issue', issueSchema);