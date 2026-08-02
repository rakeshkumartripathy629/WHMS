import { z } from 'zod';
import { ReturnReason, ReturnStatus } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

const returnItemSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  reason: z.nativeEnum(ReturnReason),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const createReturnSchema = z.object({
  returnNumber: z
    .string()
    .trim()
    .min(3, 'Return number must be at least 3 characters')
    .max(50, 'Return number must be at most 50 characters'),
  salesOrderId: objectIdSchema,
  customerId: objectIdSchema,
  warehouseId: objectIdSchema,
  items: z.array(returnItemSchema).min(1, 'At least one return item is required'),
  status: z.nativeEnum(ReturnStatus).optional(),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const updateReturnSchema = createReturnSchema.partial();

export const returnIdParamsSchema = z.object({
  returnId: objectIdSchema
});

export const returnQuerySchema = z.object({
  salesOrderId: objectIdSchema.optional(),
  customerId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  status: z.nativeEnum(ReturnStatus).optional(),
  search: z.string().trim().optional()
});

export type CreateReturnInput = z.infer<typeof createReturnSchema>;
export type UpdateReturnInput = z.infer<typeof updateReturnSchema>;
export type ReturnIdParams = z.infer<typeof returnIdParamsSchema>;
export type ReturnQuery = z.infer<typeof returnQuerySchema>;
