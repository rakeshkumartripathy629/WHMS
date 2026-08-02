import { Schema, model, type Model, type Types } from 'mongoose';
import { ReservationStatus } from '@shared/enums';

export interface IReservationItem {
  productId: Types.ObjectId;
  quantity: number;
  notes?: string | null;
}

export interface IReservation {
  _id: Types.ObjectId;
  reservationNumber: string;
  warehouseId: Types.ObjectId;
  customerId?: Types.ObjectId | null;
  items: IReservationItem[];
  status: ReservationStatus;
  reservedAt: Date;
  fulfilledAt?: Date | null;
  releasedAt?: Date | null;
  expiresAt?: Date | null;
  expiredAt?: Date | null;
  notes?: string | null;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const reservationItemSchema = new Schema<IReservationItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    notes: { type: String, trim: true, maxlength: 1000, default: null }
  },
  { _id: false }
);

const reservationSchema = new Schema<IReservation>(
  {
    reservationNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true
    },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    items: { type: [reservationItemSchema], required: true, default: [] },
    status: {
      type: String,
      enum: Object.values(ReservationStatus),
      default: ReservationStatus.ACTIVE,
      index: true
    },
    reservedAt: { type: Date, default: () => new Date(), index: true },
    fulfilledAt: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null, index: true },
    expiredAt: { type: Date, default: null },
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

reservationSchema.index({ reservationNumber: 1, deletedAt: 1 }, { unique: true });

export const ReservationModel: Model<IReservation> = model<IReservation>(
  'Reservation',
  reservationSchema
);
