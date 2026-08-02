import { Schema, model, type Model, type Types } from 'mongoose';

export interface ICustomer {
  _id: Types.ObjectId;
  name: string;
  email: string;
  company?: string | null;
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

const customerSchema = new Schema<ICustomer>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    company: { type: String, trim: true, maxlength: 150, default: null },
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

customerSchema.index({ name: 1, deletedAt: 1 });
customerSchema.index({ email: 1, deletedAt: 1 });

export const CustomerModel: Model<ICustomer> = model<ICustomer>('Customer', customerSchema);
