import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IJob extends Document {
  title: string;
  company: string;
  location: string;
  workMode: 'remote' | 'hybrid' | 'onsite';
  employmentType: 'internship' | 'full_time';
  experienceLevel: 'fresher' | 'junior' | 'mid';
  description: string;
  requiredSkills: string[];
  salaryRange?: string;
  applyUrl: string;
  sourceType: 'admin_verified' | 'external_search';
  isActive: boolean;
  postedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, trim: true, index: true },
    company: { type: String, required: true, trim: true, index: true },
    location: { type: String, required: true, trim: true, index: true },
    workMode: { type: String, enum: ['remote', 'hybrid', 'onsite'], required: true, index: true },
    employmentType: { type: String, enum: ['internship', 'full_time'], required: true, index: true },
    experienceLevel: { type: String, enum: ['fresher', 'junior', 'mid'], default: 'fresher', index: true },
    description: { type: String, required: true },
    requiredSkills: { type: [String], default: [] },
    salaryRange: { type: String },
    applyUrl: { type: String, required: true },
    sourceType: { type: String, enum: ['admin_verified', 'external_search'], default: 'admin_verified' },
    isActive: { type: Boolean, default: true, index: true },
    postedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Job: Model<IJob> = mongoose.models.Job || mongoose.model<IJob>('Job', jobSchema);
