import { Schema, model, type Model, type Types } from 'mongoose';
import { SalesOrderStatus } from '@shared/enums';

export interface ISalesOrderItem {
  productId: Types.ObjectId;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ISalesOrder {
  _id: Types.ObjectId;
  orderNumber: string;
  customerId: Types.ObjectId;
  warehouseId: Types.ObjectId;
  items: ISalesOrderItem[];
  status: SalesOrderStatus;
  expectedDelivery?: Date | null;
  placedAt: Date;
  shippedAt?: Date | null;
  deliveredAt?: Date | null;
  notes?: string | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const salesOrderItemSchema = new Schema<ISalesOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const salesOrderSchema = new Schema<ISalesOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    items: { type: [salesOrderItemSchema], required: true, default: [] },
    status: {
      type: String,
      enum: Object.values(SalesOrderStatus),
      default: SalesOrderStatus.PENDING,
      index: true
    },
    expectedDelivery: { type: Date, default: null },
    placedAt: { type: Date, default: () => new Date(), index: true },
    shippedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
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

salesOrderSchema.index({ orderNumber: 1, deletedAt: 1 }, { unique: true });

export const SalesOrderModel: Model<ISalesOrder> = model<ISalesOrder>(
  'SalesOrder',
  salesOrderSchema
);
