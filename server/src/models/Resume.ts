import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IResume extends Document {
  userId: mongoose.Types.ObjectId;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  extractedText: string;
  targetRole: string;
  jobDescription?: string;
  estimatedAtsScore: number;
  scoreDisclaimer: string;
  structureAnalysis: {
    hasContact: boolean;
    hasSummary: boolean;
    hasExperience: boolean;
    hasEducation: boolean;
    hasSkills: boolean;
    hasProjects: boolean;
    wordCount: number;
    feedback: string[];
  };
  extractedSkills: string[];
  missingKeywords: string[];
  skillGaps: string[];
  improvementSuggestions: string[];
  generatedSummary: string;
  analysisMode: 'gemini' | 'local_practice';
  createdAt: Date;
  updatedAt: Date;
}

const resumeSchema = new Schema<IResume>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true },
    extractedText: { type: String, required: true, select: false },
    targetRole: { type: String, required: true },
    jobDescription: { type: String },
    estimatedAtsScore: { type: Number, required: true, min: 0, max: 100 },
    scoreDisclaimer: {
      type: String,
      default:
        'Estimated compatibility indicator for preparation only. Not a guarantee of automated employer ATS outcomes.',
    },
    structureAnalysis: {
      hasContact: Boolean,
      hasSummary: Boolean,
      hasExperience: Boolean,
      hasEducation: Boolean,
      hasSkills: Boolean,
      hasProjects: Boolean,
      wordCount: Number,
      feedback: [String],
    },
    extractedSkills: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    skillGaps: { type: [String], default: [] },
    improvementSuggestions: { type: [String], default: [] },
    generatedSummary: { type: String, default: '' },
    analysisMode: { type: String, enum: ['gemini', 'local_practice'], default: 'local_practice' },
  },
  { timestamps: true }
);

export const Resume: Model<IResume> = mongoose.models.Resume || mongoose.model<IResume>('Resume', resumeSchema);
