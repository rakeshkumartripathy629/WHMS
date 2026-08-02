import { Schema, model, type Model } from 'mongoose';
import type { AuditAction, EntityName } from '@shared/enums';

export interface IAuditLog {
  actorId?: Schema.Types.ObjectId | string | null;
  actorEmail?: string;
  actorRole?: string;
  action: AuditAction;
  entity: EntityName;
  entityId?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  requestId?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorEmail: { type: String, trim: true, index: true },
    actorRole: { type: String, index: true },
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true, index: true },
    entityId: { type: String, index: true },
    before: { type: Schema.Types.Mixed, default: undefined },
    after: { type: Schema.Types.Mixed, default: undefined },
    metadata: { type: Schema.Types.Mixed, default: undefined },
    ip: { type: String },
    userAgent: { type: String },
    requestId: { type: String }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false
  }
);

auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export const AuditLogModel: Model<IAuditLog> = model<IAuditLog>('AuditLog', auditLogSchema);
