import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRoadmapTask {
  id: string;
  title: string;
  type: 'subject' | 'assessment' | 'coding' | 'interview' | 'project';
  estimatedMinutes: number;
  completed: boolean;
}

export interface IRoadmapMilestone {
  title: string;
  weekNumber: number;
  focusArea: string;
  status: 'pending' | 'in_progress' | 'completed';
  tasks: IRoadmapTask[];
}

export interface ICareerRoadmap extends Document {
  userId: mongoose.Types.ObjectId;
  targetRole: string;
  weeklyHours: number;
  generationMode: 'gemini' | 'local_practice';
  summary: string;
  milestones: IRoadmapMilestone[];
  createdAt: Date;
  updatedAt: Date;
}

const careerRoadmapSchema = new Schema<ICareerRoadmap>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetRole: { type: String, required: true },
    weeklyHours: { type: Number, default: 12 },
    generationMode: { type: String, enum: ['gemini', 'local_practice'], default: 'local_practice' },
    summary: { type: String, required: true },
    milestones: [
      {
        title: String,
        weekNumber: Number,
        focusArea: String,
        status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
        tasks: [
          {
            id: String,
            title: String,
            type: { type: String, enum: ['subject', 'assessment', 'coding', 'interview', 'project'] },
            estimatedMinutes: Number,
            completed: { type: Boolean, default: false },
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

export const CareerRoadmap: Model<ICareerRoadmap> =
  mongoose.models.CareerRoadmap || mongoose.model<ICareerRoadmap>('CareerRoadmap', careerRoadmapSchema);
