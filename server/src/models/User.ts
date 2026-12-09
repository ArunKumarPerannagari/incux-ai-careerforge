import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = 'student' | 'admin';
export type UserStatus = 'active' | 'suspended' | 'pending';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  status: UserStatus;
  onboardingCompleted: boolean;
  aiConsentGranted: boolean;
  aiConsentUpdatedAt?: Date;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'admin'], required: true, default: 'student', immutable: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: ['active', 'suspended', 'pending'], default: 'active', index: true },
    onboardingCompleted: { type: Boolean, default: false },
    aiConsentGranted: { type: Boolean, default: false },
    aiConsentUpdatedAt: { type: Date },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
