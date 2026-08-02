import { Schema, model, type Model, type Types } from 'mongoose';

export interface IInventory {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  warehouseId: Types.ObjectId;
  quantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  batchNumber?: string | null;
  lotNumber?: string | null;
  expiryDate?: Date | null;
  unitCost?: number | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const inventorySchema = new Schema<IInventory>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    quantity: { type: Number, default: 0, min: 0 },
    reservedQuantity: { type: Number, default: 0, min: 0 },
    damagedQuantity: { type: Number, default: 0, min: 0 },
    minStock: { type: Number, default: 0, min: 0 },
    maxStock: { type: Number, default: 0, min: 0 },
    reorderPoint: { type: Number, default: 0, min: 0 },
    batchNumber: { type: String, trim: true, maxlength: 100, default: null, index: true },
    lotNumber: { type: String, trim: true, maxlength: 100, default: null, index: true },
    expiryDate: { type: Date, default: null },
    unitCost: { type: Number, default: 0, min: 0 },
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

inventorySchema.index({ productId: 1, warehouseId: 1, deletedAt: 1 }, { unique: true });

export const InventoryModel: Model<IInventory> = model<IInventory>('Inventory', inventorySchema);
