import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICodingProblem extends Document {
  slug: string;
  title: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  description: string;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation: string }>;
  starterCode: Record<string, string>;
  testCases: Array<{ input: string; expectedOutput: string; isHidden: boolean }>;
  hints: string[];
  solutionExplanation: string;
  supportedLanguages: string[];
  createdAt: Date;
  updatedAt: Date;
}

const codingProblemSchema = new Schema<ICodingProblem>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    topic: { type: String, required: true, index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true, index: true },
    description: { type: String, required: true },
    constraints: { type: [String], default: [] },
    examples: [
      {
        input: String,
        output: String,
        explanation: String,
      },
    ],
    starterCode: { type: Schema.Types.Mixed, default: {} },
    testCases: [
      {
        input: { type: String, required: true },
        expectedOutput: { type: String, required: true },
        isHidden: { type: Boolean, default: false },
      },
    ],
    hints: { type: [String], default: [] },
    solutionExplanation: { type: String, required: true },
    supportedLanguages: {
      type: [String],
      default: ['python', 'javascript', 'java', 'cpp', 'c'],
    },
  },
  { timestamps: true }
);

export const CodingProblem: Model<ICodingProblem> =
  mongoose.models.CodingProblem || mongoose.model<ICodingProblem>('CodingProblem', codingProblemSchema);
