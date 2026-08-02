import { Schema, model, type Model, type Types } from 'mongoose';

export interface ISetting {
  _id: Types.ObjectId;
  key: string;
  group: string;
  value: unknown;
  label?: string;
  description?: string;
  isSecret: boolean;
  updatedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const settingSchema = new Schema<ISetting>(
  {
    key: { type: String, required: true, trim: true },
    group: {
      type: String,
      required: true,
      trim: true,
      default: 'general',
      index: true
    },
    value: { type: Schema.Types.Mixed, required: true },
    label: { type: String, trim: true, default: null },
    description: { type: String, trim: true, maxlength: 1000, default: null },
    isSecret: { type: Boolean, default: false },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        if (ret.isSecret && ret.value !== undefined && ret.value !== null) {
          ret.value = '••••••••';
        }
        delete ret.__v;
        return ret;
      }
    }
  }
);

settingSchema.index({ key: 1, group: 1 }, { unique: true });

export const SettingModel: Model<ISetting> = model<ISetting>('Setting', settingSchema);
