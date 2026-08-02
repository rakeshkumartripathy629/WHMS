import { z } from 'zod';
import { AdjustmentType, AdjustmentStatus } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createAdjustmentSchema = z.object({
  adjustmentNumber: z
    .string()
    .trim()
    .min(3, 'Adjustment number must be at least 3 characters')
    .max(50, 'Adjustment number must be at most 50 characters'),
  warehouseId: objectIdSchema,
  productId: objectIdSchema,
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  type: z.nativeEnum(AdjustmentType),
  status: z.nativeEnum(AdjustmentStatus).optional(),
  reason: z.string().trim().max(255).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  approvedAt: z.preprocess(
    (value) => (typeof value === 'string' ? new Date(value) : value),
    z.date().optional().nullable()
  )
});

export const updateAdjustmentSchema = createAdjustmentSchema.partial();

export const adjustmentIdParamsSchema = z.object({
  adjustmentId: objectIdSchema
});

export const adjustmentQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  productId: objectIdSchema.optional(),
  status: z.nativeEnum(AdjustmentStatus).optional(),
  type: z.nativeEnum(AdjustmentType).optional(),
  search: z.string().trim().optional()
});

export type CreateAdjustmentInput = z.infer<typeof createAdjustmentSchema>;
export type UpdateAdjustmentInput = z.infer<typeof updateAdjustmentSchema>;
export type AdjustmentIdParams = z.infer<typeof adjustmentIdParamsSchema>;
export type AdjustmentQuery = z.infer<typeof adjustmentQuerySchema>;
