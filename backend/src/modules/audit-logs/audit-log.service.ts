import type { Request } from 'express';
import { AuditLogModel, type IAuditLog } from '@modules/audit-logs/audit-log.model';
import type { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import { Logger } from '@config/logger';

export interface AuditLogInput {
  user?: AuthUser;
  action: AuditAction;
  entity: EntityName;
  entityId?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  req?: Request;
}

function extractRequestMeta(req?: Request): { ip?: string; userAgent?: string; requestId?: string } {
  if (!req) return {};
  return {
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    requestId: (req as { requestId?: string }).requestId
  };
}

function sanitizeForAudit(value: unknown): unknown {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'object') return value;

  const clone = JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  delete clone.password;
  delete clone.refreshToken;
  delete clone.__v;
  return clone;
}

export const auditService = {
  async log(input: AuditLogInput): Promise<IAuditLog> {
    const meta = extractRequestMeta(input.req);
    const doc = await AuditLogModel.create({
      actorId: input.user?.id ?? null,
      actorEmail: input.user?.email,
      actorRole: input.user?.role,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      before: input.before ? sanitizeForAudit(input.before) : undefined,
      after: input.after ? sanitizeForAudit(input.after) : undefined,
      metadata: input.metadata,
      ip: meta.ip,
      userAgent: meta.userAgent,
      requestId: meta.requestId
    }).catch((error: Error) => {
      Logger.error('Failed to persist audit log', error);
      return null;
    });

    if (doc) {
      Logger.debug(
        `Audit: ${input.user?.email ?? 'system'} ${input.action} ${input.entity} ${input.entityId ?? ''}`
      );
    }

    return doc as IAuditLog;
  },

  async query(filter: Record<string, unknown>, options: { skip: number; limit: number; sort: Record<string, 1 | -1> }) {
    const [items, total] = await Promise.all([
      AuditLogModel.find(filter).sort(options.sort).skip(options.skip).limit(options.limit).lean(),
      AuditLogModel.countDocuments(filter)
    ]);
    return { items, total };
  }
};
