import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

const auditActionSchema = z.enum([
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'APPROVE',
  'REJECT',
  'VIEW',
  'EXPORT',
  'DOWNLOAD'
]);

const entitySchema = z.enum([
  'USER',
  'WAREHOUSE',
  'PRODUCT',
  'CATEGORY',
  'BRAND',
  'SUPPLIER',
  'CUSTOMER',
  'INVENTORY',
  'PURCHASE_ORDER',
  'SALES_ORDER',
  'RESERVATION',
  'TRANSFER',
  'ADJUSTMENT',
  'DAMAGE',
  'RETURN',
  'SETTING'
]);

export const auditLogQuerySchema = z.object({
  action: auditActionSchema.optional(),
  entity: entitySchema.optional(),
  actorId: objectIdSchema.optional(),
  actorEmail: z.string().trim().email('Invalid email').optional(),
  entityId: z.string().trim().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().trim().optional()
});

export const auditLogParamsSchema = z.object({
  auditLogId: objectIdSchema
});

export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;
export type AuditLogParams = z.infer<typeof auditLogParamsSchema>;
