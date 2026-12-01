import mongoose, { Schema, Types } from 'mongoose';

export type OrgRole = 'ADMIN' | 'MANAGER' | 'MEMBER';

export interface IMembership {
  userId: Types.ObjectId;
  organizationId: Types.ObjectId;
  role: OrgRole;
  createdAt: Date;
  updatedAt: Date;
}

const membershipSchema = new Schema<IMembership>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    role: { type: String, enum: ['ADMIN', 'MANAGER', 'MEMBER'], default: 'MEMBER' },
  },
  { timestamps: true }
);

// Prevent duplicate memberships & speed up RBAC middleware lookups
membershipSchema.index({ userId: 1, organizationId: 1 }, { unique: true });
membershipSchema.index({ organizationId: 1 });

export const Membership = mongoose.model<IMembership>('Membership', membershipSchema);
