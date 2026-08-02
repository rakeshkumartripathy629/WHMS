import { z } from 'zod';
import { PurchaseOrderStatus } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

const orderItemSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  unitPrice: z.number().nonnegative('Unit price must be non-negative')
});

export const createPurchaseOrderSchema = z.object({
  orderNumber: z.string().trim().min(3, 'Order number must be at least 3 characters').max(50, 'Order number must be at most 50 characters'),
  supplierId: objectIdSchema,
  warehouseId: objectIdSchema,
  items: z.array(orderItemSchema).min(1, 'At least one item is required'),
  status: z.nativeEnum(PurchaseOrderStatus).optional(),
  expectedArrival: z.string().datetime().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const updatePurchaseOrderSchema = createPurchaseOrderSchema.partial();

export const purchaseOrderIdParamsSchema = z.object({
  purchaseOrderId: objectIdSchema
});

export const purchaseOrderQuerySchema = z.object({
  supplierId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  status: z.nativeEnum(PurchaseOrderStatus).optional(),
  search: z.string().trim().optional()
});

export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type UpdatePurchaseOrderInput = z.infer<typeof updatePurchaseOrderSchema>;
export type PurchaseOrderIdParams = z.infer<typeof purchaseOrderIdParamsSchema>;
export type PurchaseOrderQuery = z.infer<typeof purchaseOrderQuerySchema>;
