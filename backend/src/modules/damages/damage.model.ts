import { Schema, model, type Model, type Types } from 'mongoose';

export interface IDamageItem {
  productId: Types.ObjectId;
  quantity: number;
  reason?: string | null;
  notes?: string | null;
}

export interface IDamage {
  _id: Types.ObjectId;
  damageNumber: string;
  warehouseId: Types.ObjectId;
  items: IDamageItem[];
  reportedAt: Date;
  notes?: string | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const damageItemSchema = new Schema<IDamageItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    reason: { type: String, trim: true, maxlength: 255, default: null },
    notes: { type: String, trim: true, maxlength: 1000, default: null }
  },
  { _id: false }
);

const damageSchema = new Schema<IDamage>(
  {
    damageNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    items: { type: [damageItemSchema], required: true, default: [] },
    reportedAt: { type: Date, default: () => new Date(), index: true },
    notes: { type: String, trim: true, maxlength: 1000, default: null },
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

damageSchema.index({ damageNumber: 1, deletedAt: 1 }, { unique: true });

export const DamageModel: Model<IDamage> = model<IDamage>('Damage', damageSchema);
