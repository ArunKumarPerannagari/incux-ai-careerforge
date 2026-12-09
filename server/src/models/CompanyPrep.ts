import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICompanyPrep extends Document {
  slug: string;
  companyName: string;
  overview: string;
  verifiedHiringNote: string;
  technicalTopics: string[];
  aptitudeFocus: string[];
  codingTopics: string[];
  interviewFocus: string[];
  practiceQuestions: Array<{
    category: 'technical' | 'aptitude' | 'interview';
    prompt: string;
    options?: string[];
    correctIndex?: number;
    guidance: string;
    isAiPractice: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const companyPrepSchema = new Schema<ICompanyPrep>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    companyName: { type: String, required: true },
    overview: { type: String, required: true },
    verifiedHiringNote: { type: String, required: true },
    technicalTopics: { type: [String], default: [] },
    aptitudeFocus: { type: [String], default: [] },
    codingTopics: { type: [String], default: [] },
    interviewFocus: { type: [String], default: [] },
    practiceQuestions: [
      {
        category: { type: String, enum: ['technical', 'aptitude', 'interview'], required: true },
        prompt: { type: String, required: true },
        options: [String],
        correctIndex: Number,
        guidance: String,
        isAiPractice: { type: Boolean, default: true },
      },
    ],
  },
  { timestamps: true }
);

export const CompanyPrep: Model<ICompanyPrep> =
  mongoose.models.CompanyPrep || mongoose.model<ICompanyPrep>('CompanyPrep', companyPrepSchema);
