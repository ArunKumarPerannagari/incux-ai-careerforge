import mongoose, { Schema, Document, Model } from 'mongoose';

export type ModuleCategory = 'technical' | 'aptitude' | 'communication';

export interface ILearningModule extends Document {
  slug: string;
  title: string;
  category: ModuleCategory;
  subject: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  order: number;
  estimatedHours: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const learningModuleSchema = new Schema<ILearningModule>(
  {
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, enum: ['technical', 'aptitude', 'communication'], required: true, index: true },
    subject: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true, index: true },
    order: { type: Number, default: 0 },
    estimatedHours: { type: Number, default: 4 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const LearningModule: Model<ILearningModule> =
  mongoose.models.LearningModule || mongoose.model<ILearningModule>('LearningModule', learningModuleSchema);
