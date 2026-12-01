import mongoose, { Schema, Types } from 'mongoose';

export type ActivityAction =
  | 'ISSUE_CREATED'
  | 'STATUS_CHANGED'
  | 'PRIORITY_CHANGED'
  | 'ASSIGNEE_CHANGED'
  | 'ISSUE_UPDATED'
  | 'COMMENT_ADDED';

export interface IActivityLog {
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  issueId: Types.ObjectId;
  actorId: Types.ObjectId;
  action: ActivityAction;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: [
        'ISSUE_CREATED',
        'STATUS_CHANGED',
        'PRIORITY_CHANGED',
        'ASSIGNEE_CHANGED',
        'ISSUE_UPDATED',
        'COMMENT_ADDED',
      ],
      required: true,
    },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activityLogSchema.index({ issueId: 1, createdAt: -1 });
activityLogSchema.index({ organizationId: 1, createdAt: -1 });

export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
