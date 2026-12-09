import mongoose, { Schema, Document, Model } from 'mongoose';

export type InterviewCategory = 'technical' | 'hr' | 'behavioral' | 'role_specific' | 'company_oriented';

export interface IInterviewTurn {
  questionNumber: number;
  question: string;
  isFollowUp: boolean;
  answer?: string;
  inputMode?: 'text' | 'voice';
  evaluation?: {
    technicalAccuracy: number;
    relevance: number;
    clarity: number;
    examplesScore: number;
    feedback: string;
    improvedAnswer: string;
  };
  answeredAt?: Date;
}

export interface IInterviewSession extends Document {
  userId: mongoose.Types.ObjectId;
  category: InterviewCategory;
  targetRole: string;
  targetCompany?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  consentAccepted: boolean;
  mode: 'gemini' | 'local_practice';
  status: 'in_progress' | 'completed';
  maxQuestions: number;
  turns: IInterviewTurn[];
  createdAt: Date;
  updatedAt: Date;
}

const interviewSessionSchema = new Schema<IInterviewSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: {
      type: String,
      enum: ['technical', 'hr', 'behavioral', 'role_specific', 'company_oriented'],
      required: true,
    },
    targetRole: { type: String, required: true },
    targetCompany: { type: String },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate' },
    consentAccepted: { type: Boolean, required: true, default: false },
    mode: { type: String, enum: ['gemini', 'local_practice'], default: 'local_practice' },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress', index: true },
    maxQuestions: { type: Number, default: 5 },
    turns: [
      {
        questionNumber: { type: Number, required: true },
        question: { type: String, required: true },
        isFollowUp: { type: Boolean, default: false },
        answer: { type: String },
        inputMode: { type: String, enum: ['text', 'voice'], default: 'text' },
        evaluation: {
          technicalAccuracy: Number,
          relevance: Number,
          clarity: Number,
          examplesScore: Number,
          feedback: String,
          improvedAnswer: String,
        },
        answeredAt: Date,
      },
    ],
  },
  { timestamps: true }
);

export const InterviewSession: Model<IInterviewSession> =
  mongoose.models.InterviewSession || mongoose.model<IInterviewSession>('InterviewSession', interviewSessionSchema);
