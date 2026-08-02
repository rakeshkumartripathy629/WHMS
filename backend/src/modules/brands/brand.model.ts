import { Schema, model, type Model, type Types } from 'mongoose';

export interface IBrand {
  _id: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  logoUrl?: string;
  website?: string;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const brandSchema = new Schema<IBrand>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
      index: true
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 20,
      index: true
    },
    description: { type: String, trim: true, maxlength: 1000, default: null },
    logoUrl: { type: String, trim: true, default: null },
    website: { type: String, trim: true, default: null },
    isActive: { type: Boolean, default: true, index: true },
    deletedAt: { type: Date, default: null, index: true }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.deletedAt;
        delete ret.__v;
        return ret;
      }
    }
  }
);

brandSchema.index({ name: 1, deletedAt: 1 });

export const BrandModel: Model<IBrand> = model<IBrand>('Brand', brandSchema);