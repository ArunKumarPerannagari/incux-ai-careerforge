import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IComponentScore {
  score: number | null;
  weight: number;
  status: 'available' | 'not_assessed';
  evidenceCount: number;
}

export interface IReadinessScore extends Document {
  userId: mongoose.Types.ObjectId;
  overallScore: number | null;
  evaluatedWeightPercent: number;
  components: {
    technical: IComponentScore;
    coding: IComponentScore;
    aptitude: IComponentScore;
    mockInterview: IComponentScore;
    communication: IComponentScore;
    resume: IComponentScore;
  };
  recommendations: string[];
  calculatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const componentSchema = new Schema<IComponentScore>(
  {
    score: { type: Number, default: null },
    weight: { type: Number, required: true },
    status: { type: String, enum: ['available', 'not_assessed'], required: true },
    evidenceCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const readinessScoreSchema = new Schema<IReadinessScore>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    overallScore: { type: Number, default: null },
    evaluatedWeightPercent: { type: Number, required: true, default: 0 },
    components: {
      technical: componentSchema,
      coding: componentSchema,
      aptitude: componentSchema,
      mockInterview: componentSchema,
      communication: componentSchema,
      resume: componentSchema,
    },
    recommendations: { type: [String], default: [] },
    calculatedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const ReadinessScore: Model<IReadinessScore> =
  mongoose.models.ReadinessScore || mongoose.model<IReadinessScore>('ReadinessScore', readinessScoreSchema);
