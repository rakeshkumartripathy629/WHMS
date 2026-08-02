import { Schema, model, type Model, type Types } from 'mongoose';
import { WarehouseStatus, WarehouseType } from '@shared/enums';

export interface IWarehouseAddress {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface IWarehouseCapacity {
  total: number;
  used: number;
  unit: string;
}

export interface IWarehouse {
  _id: Types.ObjectId;
  code: string;
  name: string;
  type: WarehouseType;
  status: WarehouseStatus;
  description?: string;
  address?: IWarehouseAddress;
  phone?: string;
  email?: string;
  managerId?: Types.ObjectId | null;
  capacity: IWarehouseCapacity;
  totalBins: number;
  isDefault: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const warehouseSchema = new Schema<IWarehouse>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
      index: true
    },
    type: {
      type: String,
      enum: Object.values(WarehouseType),
      default: WarehouseType.STORAGE,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(WarehouseStatus),
      default: WarehouseStatus.ACTIVE,
      index: true
    },
    description: { type: String, trim: true, maxlength: 1000, default: null },
    address: {
      street: { type: String, trim: true, default: null },
      city: { type: String, trim: true, default: null },
      state: { type: String, trim: true, default: null },
      postalCode: { type: String, trim: true, default: null },
      country: { type: String, trim: true, default: null }
    },
    phone: { type: String, trim: true, default: null },
    email: { type: String, trim: true, lowercase: true, default: null },
    managerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    capacity: {
      total: { type: Number, required: true, min: 0, default: 0 },
      used: { type: Number, min: 0, default: 0 },
      unit: { type: String, trim: true, default: 'SQM' }
    },
    totalBins: { type: Number, min: 0, default: 0 },
    isDefault: { type: Boolean, default: false, index: true },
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

warehouseSchema.index({ name: 1, deletedAt: 1 });
warehouseSchema.index({ type: 1, status: 1, deletedAt: 1 });

export const WarehouseModel: Model<IWarehouse> = model<IWarehouse>('Warehouse', warehouseSchema);
