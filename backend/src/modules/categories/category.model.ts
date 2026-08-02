import { Schema, model, type Model, type Types } from 'mongoose';

export interface ICategory {
  _id: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  parentId?: Types.ObjectId | null;
  level: number;
  path: string;
  isActive: boolean;
  sortOrder: number;
  imageUrl?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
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
    parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    level: { type: Number, min: 0, max: 5, default: 0 },
    path: { type: String, trim: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    imageUrl: { type: String, trim: true, default: null },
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

categorySchema.index({ name: 1, deletedAt: 1 });
categorySchema.index({ parentId: 1, isActive: 1, deletedAt: 1 });

export const CategoryModel: Model<ICategory> = model<ICategory>('Category', categorySchema);