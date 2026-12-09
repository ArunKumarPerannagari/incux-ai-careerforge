import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILesson extends Document {
  moduleId: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  order: number;
  summary: string;
  contentMarkdown: string;
  codeExamples: Array<{
    language: string;
    title: string;
    code: string;
    explanation: string;
  }>;
  practiceQuestions: Array<{
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  estimatedMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<ILesson>(
  {
    moduleId: { type: Schema.Types.ObjectId, ref: 'LearningModule', required: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true },
    order: { type: Number, default: 0 },
    summary: { type: String, required: true },
    contentMarkdown: { type: String, required: true },
    codeExamples: [
      {
        language: { type: String, required: true },
        title: { type: String, required: true },
        code: { type: String, required: true },
        explanation: { type: String, required: true },
      },
    ],
    practiceQuestions: [
      {
        prompt: { type: String, required: true },
        options: { type: [String], required: true },
        correctIndex: { type: Number, required: true },
        explanation: { type: String, required: true },
      },
    ],
    estimatedMinutes: { type: Number, default: 20 },
  },
  { timestamps: true }
);

lessonSchema.index({ moduleId: 1, slug: 1 }, { unique: true });

export const Lesson: Model<ILesson> = mongoose.models.Lesson || mongoose.model<ILesson>('Lesson', lessonSchema);
