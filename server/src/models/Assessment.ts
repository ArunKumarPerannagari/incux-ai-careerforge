import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAssessmentQuestionItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface IAssessment extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  category: 'technical' | 'aptitude' | 'communication';
  subject: string;
  topic: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  targetRole: string;
  timed: boolean;
  durationSeconds: number;
  questionCount: number;
  source: 'curated' | 'gemini' | 'local_practice';
  requiresVerification: boolean;
  inlineQuestions: IAssessmentQuestionItem[];
  createdAt: Date;
  updatedAt: Date;
}

const assessmentSchema = new Schema<IAssessment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    category: { type: String, enum: ['technical', 'aptitude', 'communication'], required: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true },
    targetRole: { type: String, default: 'Software Engineer' },
    timed: { type: Boolean, default: true },
    durationSeconds: { type: Number, default: 600 },
    questionCount: { type: Number, required: true },
    source: { type: String, enum: ['curated', 'gemini', 'local_practice'], default: 'local_practice' },
    requiresVerification: { type: Boolean, default: true },
    inlineQuestions: [
      {
        prompt: { type: String, required: true },
        options: { type: [String], required: true },
        correctIndex: { type: Number, required: true },
        explanation: { type: String, required: true },
        topic: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

export const Assessment: Model<IAssessment> =
  mongoose.models.Assessment || mongoose.model<IAssessment>('Assessment', assessmentSchema);
