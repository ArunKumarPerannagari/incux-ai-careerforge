import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IQuestion extends Document {
  subject: string;
  topic: string;
  category: 'technical' | 'aptitude' | 'communication';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  tags: string[];
  source: 'curated' | 'ai_generated';
  requiresVerification: boolean;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const questionSchema = new Schema<IQuestion>(
  {
    subject: { type: String, required: true, trim: true, index: true },
    topic: { type: String, required: true, trim: true, index: true },
    category: { type: String, enum: ['technical', 'aptitude', 'communication'], required: true, index: true },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true, index: true },
    prompt: { type: String, required: true },
    options: {
      type: [String],
      required: true,
      validate: [(v: string[]) => v.length >= 2 && v.length <= 6, 'Question must have 2 to 6 options'],
    },
    correctIndex: { type: Number, required: true, min: 0 },
    explanation: { type: String, required: true },
    tags: { type: [String], default: [] },
    source: { type: String, enum: ['curated', 'ai_generated'], default: 'curated' },
    requiresVerification: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Question: Model<IQuestion> = mongoose.models.Question || mongoose.model<IQuestion>('Question', questionSchema);
