import { Schema, model, type Model, type Types } from 'mongoose';
import { UnitType } from '@shared/enums';

export interface IProduct {
  _id: Types.ObjectId;
  name: string;
  sku: string;
  barcode?: string | null;
  description?: string | null;
  categoryId?: Types.ObjectId | null;
  brandId?: Types.ObjectId | null;
  supplierId?: Types.ObjectId | null;
  warehouseId?: Types.ObjectId | null;
  unitType: UnitType;
  price?: number | null;
  cost?: number | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150, index: true },
    sku: { type: String, required: true, trim: true, uppercase: true, unique: true, index: true },
    barcode: { type: String, trim: true, unique: true, sparse: true, default: null },
    description: { type: String, trim: true, maxlength: 1000, default: null },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    brandId: { type: Schema.Types.ObjectId, ref: 'Brand', default: null, index: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', default: null, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', default: null, index: true },
    unitType: { type: String, enum: Object.values(UnitType), default: UnitType.PIECE, index: true },
    price: { type: Number, min: 0, default: null },
    cost: { type: Number, min: 0, default: null },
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

productSchema.index({ name: 1, deletedAt: 1 });

export const ProductModel: Model<IProduct> = model<IProduct>('Product', productSchema);
