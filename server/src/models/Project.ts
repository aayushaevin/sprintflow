import mongoose, { Schema, Types } from 'mongoose';

export interface IProject {
  organizationId: Types.ObjectId;
  name: string;
  key: string;
  description?: string;
  issueCounter: number;
  isArchived: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    name: { type: String, required: true, trim: true },
    key: { type: String, required: true, uppercase: true, trim: true, maxlength: 8 },
    description: { type: String, default: '' },
    issueCounter: { type: Number, default: 0 },
    isArchived: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Project keys like "ENG" must be unique inside an org, not globally
projectSchema.index({ organizationId: 1, key: 1 }, { unique: true });

export const Project = mongoose.model<IProject>('Project', projectSchema);