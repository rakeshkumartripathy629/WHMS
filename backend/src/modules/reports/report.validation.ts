import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const reportFormatSchema = z.enum(['json', 'csv', 'excel', 'pdf']);

export const dateRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  format: reportFormatSchema.optional()
});

export const inventoryReportQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  categoryId: objectIdSchema.optional(),
  status: z.enum(['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'DAMAGED', 'EXPIRED']).optional(),
  format: reportFormatSchema.optional()
});

export const salesReportQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  warehouseId: objectIdSchema.optional(),
  status: z.string().optional(),
  format: reportFormatSchema.optional()
});

export const purchaseReportQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  supplierId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  status: z.string().optional(),
  format: reportFormatSchema.optional()
});

export const movementReportQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  productId: objectIdSchema.optional(),
  type: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  format: reportFormatSchema.optional()
});

export type ReportFormat = z.infer<typeof reportFormatSchema>;
export type DateRangeQuery = z.infer<typeof dateRangeSchema>;
export type InventoryReportQuery = z.infer<typeof inventoryReportQuerySchema>;
export type SalesReportQuery = z.infer<typeof salesReportQuerySchema>;
export type PurchaseReportQuery = z.infer<typeof purchaseReportQuerySchema>;
export type MovementReportQuery = z.infer<typeof movementReportQuerySchema>;
