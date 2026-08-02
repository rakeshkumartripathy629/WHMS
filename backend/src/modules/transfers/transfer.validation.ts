import { z } from 'zod';
import { TransferStatus } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

const transferItemSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const createTransferSchema = z.object({
  transferNumber: z
    .string()
    .trim()
    .min(3, 'Transfer number must be at least 3 characters')
    .max(50, 'Transfer number must be at most 50 characters'),
  sourceWarehouseId: objectIdSchema,
  destinationWarehouseId: objectIdSchema,
  items: z.array(transferItemSchema).min(1, 'At least one transfer item is required'),
  status: z.nativeEnum(TransferStatus).optional(),
  shippedAt: z.preprocess(
    (value) => (typeof value === 'string' ? new Date(value) : value),
    z.date().optional().nullable()
  ),
  receivedAt: z.preprocess(
    (value) => (typeof value === 'string' ? new Date(value) : value),
    z.date().optional().nullable()
  ),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const updateTransferSchema = createTransferSchema.partial();

export const transferIdParamsSchema = z.object({
  transferId: objectIdSchema
});

export const transferQuerySchema = z.object({
  sourceWarehouseId: objectIdSchema.optional(),
  destinationWarehouseId: objectIdSchema.optional(),
  status: z.nativeEnum(TransferStatus).optional(),
  search: z.string().trim().optional()
});

export type CreateTransferInput = z.infer<typeof createTransferSchema>;
export type UpdateTransferInput = z.infer<typeof updateTransferSchema>;
export type TransferIdParams = z.infer<typeof transferIdParamsSchema>;
export type TransferQuery = z.infer<typeof transferQuerySchema>;
