import { Schema, model, type Model, type Types } from 'mongoose';
import { AdjustmentType, AdjustmentStatus } from '@shared/enums';

export interface IAdjustment {
  _id: Types.ObjectId;
  adjustmentNumber: string;
  warehouseId: Types.ObjectId;
  productId: Types.ObjectId;
  quantity: number;
  type: AdjustmentType;
  status: AdjustmentStatus;
  reason?: string | null;
  notes?: string | null;
  adjustedAt: Date;
  approvedAt?: Date | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const adjustmentSchema = new Schema<IAdjustment>(
  {
    adjustmentNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    type: { type: String, enum: Object.values(AdjustmentType), required: true, index: true },
    status: {
      type: String,
      enum: Object.values(AdjustmentStatus),
      default: AdjustmentStatus.PENDING,
      index: true
    },
    reason: { type: String, trim: true, maxlength: 255, default: null },
    notes: { type: String, trim: true, maxlength: 1000, default: null },
    adjustedAt: { type: Date, default: () => new Date(), index: true },
    approvedAt: { type: Date, default: null },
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

adjustmentSchema.index({ adjustmentNumber: 1, deletedAt: 1 }, { unique: true });

export const AdjustmentModel: Model<IAdjustment> = model<IAdjustment>(
  'Adjustment',
  adjustmentSchema
);
