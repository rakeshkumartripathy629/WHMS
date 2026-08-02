import { Schema, model, type Model, type Types } from 'mongoose';
import { PurchaseOrderStatus } from '@shared/enums';

export interface IPurchaseOrderItem {
  productId: Types.ObjectId;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface IPurchaseOrder {
  _id: Types.ObjectId;
  orderNumber: string;
  supplierId: Types.ObjectId;
  warehouseId: Types.ObjectId;
  items: IPurchaseOrderItem[];
  status: PurchaseOrderStatus;
  expectedArrival?: Date | null;
  placedAt: Date;
  receivedAt?: Date | null;
  notes?: string | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const purchaseOrderItemSchema = new Schema<IPurchaseOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const purchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    items: { type: [purchaseOrderItemSchema], required: true, default: [] },
    status: { type: String, enum: Object.values(PurchaseOrderStatus), default: PurchaseOrderStatus.PENDING_APPROVAL, index: true },
    expectedArrival: { type: Date, default: null },
    placedAt: { type: Date, default: () => new Date(), index: true },
    receivedAt: { type: Date, default: null },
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

purchaseOrderSchema.index({ orderNumber: 1, deletedAt: 1 }, { unique: true });

export const PurchaseOrderModel: Model<IPurchaseOrder> = model<IPurchaseOrder>('PurchaseOrder', purchaseOrderSchema);
