import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IInterviewReport extends Document {
  sessionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  overallScore: number;
  dimensionAverages: {
    technicalAccuracy: number;
    relevance: number;
    clarity: number;
    examplesScore: number;
  };
  strengths: string[];
  areasToImprove: string[];
  recommendations: string[];
  summary: string;
  createdAt: Date;
  updatedAt: Date;
}

const interviewReportSchema = new Schema<IInterviewReport>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    dimensionAverages: {
      technicalAccuracy: { type: Number, required: true },
      relevance: { type: Number, required: true },
      clarity: { type: Number, required: true },
      examplesScore: { type: Number, required: true },
    },
    strengths: { type: [String], default: [] },
    areasToImprove: { type: [String], default: [] },
    recommendations: { type: [String], default: [] },
    summary: { type: String, required: true },
  },
  { timestamps: true }
);

export const InterviewReport: Model<IInterviewReport> =
  mongoose.models.InterviewReport || mongoose.model<IInterviewReport>('InterviewReport', interviewReportSchema);
