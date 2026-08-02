import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createInventorySchema = z.object({
  productId: objectIdSchema,
  warehouseId: objectIdSchema,
  quantity: z.number().int().min(0).optional(),
  reservedQuantity: z.number().int().min(0).optional(),
  damagedQuantity: z.number().int().min(0).optional(),
  minStock: z.number().int().min(0).optional(),
  maxStock: z.number().int().min(0).optional(),
  reorderPoint: z.number().int().min(0).optional(),
  batchNumber: z.string().trim().max(100).optional().nullable(),
  lotNumber: z.string().trim().max(100).optional().nullable(),
  expiryDate: z.coerce.date().optional().nullable(),
  unitCost: z.number().min(0).optional(),
  isActive: z.boolean().optional()
});

export const updateInventorySchema = createInventorySchema.partial();

export const inventoryIdParamsSchema = z.object({
  inventoryId: objectIdSchema
});

export const inventoryQuerySchema = z.object({
  productId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().optional()
});

export const movementQuerySchema = z.object({
  productId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  type: z.string().trim().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
});

export const batchQuerySchema = z.object({
  productId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  status: z.enum(['valid', 'expiring', 'expired']).optional()
});

export const valuationQuerySchema = z.object({
  productId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  method: z.enum(['FIFO', 'LIFO', 'AVERAGE']).default('AVERAGE')
});

export type CreateInventoryInput = z.infer<typeof createInventorySchema>;
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>;
export type InventoryIdParams = z.infer<typeof inventoryIdParamsSchema>;
export type InventoryQuery = z.infer<typeof inventoryQuerySchema>;
export type MovementQuery = z.infer<typeof movementQuerySchema>;
export type BatchQuery = z.infer<typeof batchQuerySchema>;
export type ValuationQuery = z.infer<typeof valuationQuerySchema>;
