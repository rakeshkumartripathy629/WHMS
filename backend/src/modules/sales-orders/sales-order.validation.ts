import { z } from 'zod';
import { SalesOrderStatus } from '@shared/enums';

const salesOrderItemSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
  totalPrice: z.number().nonnegative()
});

export const createSalesOrderSchema = z.object({
  orderNumber: z.string().trim().min(1),
  customerId: z.string().trim().min(1),
  warehouseId: z.string().trim().min(1),
  items: z.array(salesOrderItemSchema).min(1),
  status: z.nativeEnum(SalesOrderStatus).optional(),
  expectedDelivery: z.string().datetime().optional(),
  notes: z.string().trim().max(1000).optional()
});

export const updateSalesOrderSchema = z.object({
  customerId: z.string().trim().min(1).optional(),
  warehouseId: z.string().trim().min(1).optional(),
  items: z.array(salesOrderItemSchema).min(1).optional(),
  status: z.nativeEnum(SalesOrderStatus).optional(),
  expectedDelivery: z.string().datetime().optional(),
  shippedAt: z.string().datetime().optional(),
  deliveredAt: z.string().datetime().optional(),
  notes: z.string().trim().max(1000).optional()
});

export const salesOrderIdParamsSchema = z.object({
  salesOrderId: z.string().trim().min(1)
});

export const salesOrderQuerySchema = z.object({
  page: z.preprocess((value) => Number(value), z.number().int().positive()).default(1),
  limit: z.preprocess((value) => Number(value), z.number().int().positive()).default(20),
  customerId: z.string().trim().optional(),
  warehouseId: z.string().trim().optional(),
  status: z.nativeEnum(SalesOrderStatus).optional(),
  orderNumber: z.string().trim().optional()
});

export type CreateSalesOrderInput = z.infer<typeof createSalesOrderSchema>;
export type UpdateSalesOrderInput = z.infer<typeof updateSalesOrderSchema>;
export type SalesOrderQuery = z.infer<typeof salesOrderQuerySchema>;
export type SalesOrderIdParams = z.infer<typeof salesOrderIdParamsSchema>;
