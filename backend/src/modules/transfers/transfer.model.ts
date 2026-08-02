import { Schema, model, type Model, type Types } from 'mongoose';
import { TransferStatus } from '@shared/enums';

export interface ITransferItem {
  productId: Types.ObjectId;
  quantity: number;
  notes?: string | null;
}

export interface ITransfer {
  _id: Types.ObjectId;
  transferNumber: string;
  sourceWarehouseId: Types.ObjectId;
  destinationWarehouseId: Types.ObjectId;
  items: ITransferItem[];
  status: TransferStatus;
  initiatedAt: Date;
  shippedAt?: Date | null;
  receivedAt?: Date | null;
  notes?: string | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const transferItemSchema = new Schema<ITransferItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    notes: { type: String, trim: true, maxlength: 1000, default: null }
  },
  { _id: false }
);

const transferSchema = new Schema<ITransfer>(
  {
    transferNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    sourceWarehouseId: {
      type: Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true
    },
    destinationWarehouseId: {
      type: Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true
    },
    items: { type: [transferItemSchema], required: true, default: [] },
    status: {
      type: String,
      enum: Object.values(TransferStatus),
      default: TransferStatus.PENDING,
      index: true
    },
    initiatedAt: { type: Date, default: () => new Date(), index: true },
    shippedAt: { type: Date, default: null },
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

transferSchema.index({ transferNumber: 1, deletedAt: 1 }, { unique: true });

export const TransferModel: Model<ITransfer> = model<ITransfer>('Transfer', transferSchema);
