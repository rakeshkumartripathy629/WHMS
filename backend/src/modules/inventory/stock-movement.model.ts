import { Schema, model, type Model, type Types } from 'mongoose';
import { InventoryMovementType } from '@shared/enums';

export interface IStockMovement {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  warehouseId: Types.ObjectId;
  type: InventoryMovementType;
  quantity: number;
  unitCost?: number | null;
  batchNumber?: string | null;
  referenceType?: string | null;
  referenceId?: Types.ObjectId | null;
  balanceAfter: number;
  reservedAfter: number;
  note?: string | null;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    type: {
      type: String,
      enum: Object.values(InventoryMovementType),
      required: true,
      index: true
    },
    quantity: { type: Number, required: true },
    unitCost: { type: Number, default: null },
    batchNumber: { type: String, trim: true, maxlength: 100, default: null, index: true },
    referenceType: { type: String, trim: true, maxlength: 100, default: null },
    referenceId: { type: Schema.Types.ObjectId, default: null, index: true },
    balanceAfter: { type: Number, required: true, default: 0 },
    reservedAfter: { type: Number, required: true, default: 0 },
    note: { type: String, trim: true, maxlength: 500, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false
  }
);

stockMovementSchema.index({ productId: 1, warehouseId: 1, createdAt: -1 });
stockMovementSchema.index({ referenceType: 1, referenceId: 1 });
stockMovementSchema.index({ type: 1, createdAt: -1 });
stockMovementSchema.index({ createdAt: -1 });

export const StockMovementModel: Model<IStockMovement> = model<IStockMovement>(
  'StockMovement',
  stockMovementSchema
);
