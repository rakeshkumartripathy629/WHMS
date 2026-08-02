import { Schema, model, type Model, type Types } from 'mongoose';
import { ReturnReason, ReturnStatus } from '@shared/enums';

export interface IReturnItem {
  productId: Types.ObjectId;
  quantity: number;
  reason: ReturnReason;
  notes?: string | null;
}

export interface IReturn {
  _id: Types.ObjectId;
  returnNumber: string;
  salesOrderId: Types.ObjectId;
  customerId: Types.ObjectId;
  warehouseId: Types.ObjectId;
  items: IReturnItem[];
  status: ReturnStatus;
  requestedAt: Date;
  approvedAt?: Date | null;
  receivedAt?: Date | null;
  inspectedAt?: Date | null;
  completedAt?: Date | null;
  notes?: string | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const returnItemSchema = new Schema<IReturnItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    reason: { type: String, enum: Object.values(ReturnReason), required: true },
    notes: { type: String, trim: true, maxlength: 1000, default: null }
  },
  { _id: false }
);

const returnSchema = new Schema<IReturn>(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    salesOrderId: { type: Schema.Types.ObjectId, ref: 'SalesOrder', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    items: { type: [returnItemSchema], required: true, default: [] },
    status: {
      type: String,
      enum: Object.values(ReturnStatus),
      default: ReturnStatus.REQUESTED,
      index: true
    },
    requestedAt: { type: Date, default: () => new Date(), index: true },
    approvedAt: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    inspectedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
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

returnSchema.index({ returnNumber: 1, deletedAt: 1 }, { unique: true });

export const ReturnModel: Model<IReturn> = model<IReturn>('Return', returnSchema);
