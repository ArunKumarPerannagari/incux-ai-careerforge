import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAssessmentAttempt extends Document {
  assessmentId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  category: 'technical' | 'aptitude' | 'communication';
  subject: string;
  topic: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  answers: Array<{
    questionIndex: number;
    selectedIndex: number;
    isCorrect: boolean;
  }>;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  timeTakenSeconds: number;
  autoSubmitted: boolean;
  topicBreakdown: Array<{
    topic: string;
    correct: number;
    total: number;
    accuracy: number;
  }>;
  recommendations: string[];
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const assessmentAttemptSchema = new Schema<IAssessmentAttempt>(
  {
    assessmentId: { type: Schema.Types.ObjectId, ref: 'Assessment', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, enum: ['technical', 'aptitude', 'communication'], required: true, index: true },
    subject: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true },
    answers: [
      {
        questionIndex: { type: Number, required: true },
        selectedIndex: { type: Number, required: true },
        isCorrect: { type: Boolean, required: true },
      },
    ],
    scorePercent: { type: Number, required: true, min: 0, max: 100 },
    correctCount: { type: Number, required: true },
    totalCount: { type: Number, required: true },
    timeTakenSeconds: { type: Number, required: true, min: 0 },
    autoSubmitted: { type: Boolean, default: false },
    topicBreakdown: [
      {
        topic: String,
        correct: Number,
        total: Number,
        accuracy: Number,
      },
    ],
    recommendations: { type: [String], default: [] },
    completedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const AssessmentAttempt: Model<IAssessmentAttempt> =
  mongoose.models.AssessmentAttempt || mongoose.model<IAssessmentAttempt>('AssessmentAttempt', assessmentAttemptSchema);
