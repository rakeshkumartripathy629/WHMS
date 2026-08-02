import type { Document, Types } from 'mongoose';
import type { Role } from '@shared/enums';

export interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}

export type MongoId = Types.ObjectId;

export interface IUser extends Document, Timestamps {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: Role;
  warehouseId?: Types.ObjectId | null;
  phone?: string;
  avatarUrl?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  failedLoginAttempts: number;
  lockedUntil?: Date | null;
  lastLoginAt?: Date | null;
  lastLoginIp?: string;
  emailVerificationToken?: string | null;
  emailVerificationExpiresAt?: Date | null;
  resetPasswordToken?: string | null;
  resetPasswordExpiresAt?: Date | null;
  deletedAt?: Date | null;
  comparePassword(candidate: string): Promise<boolean>;
}
