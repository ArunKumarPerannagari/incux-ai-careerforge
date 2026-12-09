import mongoose, { Schema, Document, Model } from 'mongoose';

export type ApplicationStatus = 'saved' | 'applied' | 'interview_scheduled' | 'selected' | 'rejected';

export interface IJobApplication extends Document {
  jobId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  status: ApplicationStatus;
  notes?: string;
  appliedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const jobApplicationSchema = new Schema<IJobApplication>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['saved', 'applied', 'interview_scheduled', 'selected', 'rejected'],
      default: 'saved',
      index: true,
    },
    notes: { type: String, maxlength: 1000 },
    appliedAt: { type: Date },
  },
  { timestamps: true }
);

jobApplicationSchema.index({ jobId: 1, userId: 1 }, { unique: true });

export const JobApplication: Model<IJobApplication> =
  mongoose.models.JobApplication || mongoose.model<IJobApplication>('JobApplication', jobApplicationSchema);
