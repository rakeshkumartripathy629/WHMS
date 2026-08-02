import { Schema, model, type Model } from 'mongoose';
import { Role } from '@shared/enums';
import { passwordService } from '@shared/services/password.service';
import type { IUser } from '@core/interfaces/models.types';

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    password: { type: String, required: true, select: false, minlength: 8 },
    role: { type: String, enum: Object.values(Role), default: Role.OPERATOR, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', default: null, index: true },
    phone: { type: String, trim: true, default: null },
    avatarUrl: { type: String, default: null },
    isEmailVerified: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, default: null },
    emailVerificationToken: { type: String, default: null, select: false },
    emailVerificationExpiresAt: { type: Date, default: null },
    resetPasswordToken: { type: String, default: null, select: false },
    resetPasswordExpiresAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null, index: true }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.password;
        delete ret.emailVerificationToken;
        delete ret.emailVerificationExpiresAt;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpiresAt;
        delete ret.deletedAt;
        delete ret.__v;
        return ret;
      }
    }
  }
);

userSchema.pre('save', async function (this: IUser, next) {
  if (!this.isModified('password')) return next();
  this.password = await passwordService.hash(this.password);
  next();
});

userSchema.methods.comparePassword = function (this: IUser, candidate: string): Promise<boolean> {
  return passwordService.compare(candidate, this.password);
};

userSchema.index({ email: 1, deletedAt: 1 });
userSchema.index({ role: 1, isActive: 1 });

export const UserModel: Model<IUser> = model<IUser>('User', userSchema);
export type { IUser } from '@core/interfaces/models.types';
