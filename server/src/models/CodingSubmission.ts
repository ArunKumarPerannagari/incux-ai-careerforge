import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICodingSubmission extends Document {
  problemId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  language: string;
  code: string;
  status: 'accepted' | 'wrong_answer' | 'runtime_error' | 'compile_error' | 'simulated_pass';
  executionEngine: 'judge0' | 'simulated_practice';
  passedCases: number;
  totalCases: number;
  runtimeMs?: number;
  memoryKb?: number;
  stdout?: string;
  stderr?: string;
  createdAt: Date;
  updatedAt: Date;
}

const codingSubmissionSchema = new Schema<ICodingSubmission>(
  {
    problemId: { type: Schema.Types.ObjectId, ref: 'CodingProblem', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    language: { type: String, required: true },
    code: { type: String, required: true },
    status: {
      type: String,
      enum: ['accepted', 'wrong_answer', 'runtime_error', 'compile_error', 'simulated_pass'],
      required: true,
    },
    executionEngine: { type: String, enum: ['judge0', 'simulated_practice'], required: true },
    passedCases: { type: Number, required: true },
    totalCases: { type: Number, required: true },
    runtimeMs: Number,
    memoryKb: Number,
    stdout: String,
    stderr: String,
  },
  { timestamps: true }
);

export const CodingSubmission: Model<ICodingSubmission> =
  mongoose.models.CodingSubmission || mongoose.model<ICodingSubmission>('CodingSubmission', codingSubmissionSchema);
