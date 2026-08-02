import { Schema, model, type Model, type Types } from 'mongoose';

export interface ISupplier {
  _id: Types.ObjectId;
  companyName: string;
  contactName?: string | null;
  email: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postalCode?: string | null;
  warehouseId?: Types.ObjectId | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const supplierSchema = new Schema<ISupplier>(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
      index: true
    },
    contactName: { type: String, trim: true, maxlength: 100, default: null },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, default: null },
    address: { type: String, trim: true, maxlength: 500, default: null },
    city: { type: String, trim: true, maxlength: 100, default: null },
    state: { type: String, trim: true, maxlength: 100, default: null },
    country: { type: String, trim: true, maxlength: 100, default: null },
    postalCode: { type: String, trim: true, maxlength: 20, default: null },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', default: null, index: true },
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

supplierSchema.index({ companyName: 1, deletedAt: 1 });
supplierSchema.index({ email: 1, deletedAt: 1 });

export const SupplierModel: Model<ISupplier> = model<ISupplier>('Supplier', supplierSchema);
