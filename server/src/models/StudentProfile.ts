import mongoose, { Schema, Document, Model } from 'mongoose';

export type PrepLevel = 'beginner' | 'intermediate' | 'advanced';

export interface IStudentProfile extends Document {
  userId: mongoose.Types.ObjectId;
  college: string;
  degree: string;
  specialization: string;
  graduationYear: number;
  technicalSkills: string[];
  preferredLanguages: string[];
  targetRole: string;
  targetCompanies: string[];
  preparationLevel: PrepLevel;
  dailyGoalMinutes: number;
  weeklyHoursAvailable: number;
  streakDays: number;
  longestStreakDays: number;
  lastActiveDate?: string;
  completedLessonIds: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const studentProfileSchema = new Schema<IStudentProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    college: { type: String, default: '', trim: true, index: true },
    degree: { type: String, default: '', trim: true },
    specialization: { type: String, default: '', trim: true, index: true },
    graduationYear: { type: Number, default: 2027, index: true },
    technicalSkills: { type: [String], default: [] },
    preferredLanguages: { type: [String], default: ['Python', 'Java'] },
    targetRole: { type: String, default: 'Software Engineer', trim: true },
    targetCompanies: { type: [String], default: [] },
    preparationLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    dailyGoalMinutes: { type: Number, default: 45, min: 15, max: 480 },
    weeklyHoursAvailable: { type: Number, default: 12, min: 1, max: 80 },
    streakDays: { type: Number, default: 0, min: 0 },
    longestStreakDays: { type: Number, default: 0, min: 0 },
    lastActiveDate: { type: String },
    completedLessonIds: [{ type: Schema.Types.ObjectId, ref: 'Lesson' }],
  },
  { timestamps: true }
);

export const StudentProfile: Model<IStudentProfile> =
  mongoose.models.StudentProfile || mongoose.model<IStudentProfile>('StudentProfile', studentProfileSchema);
