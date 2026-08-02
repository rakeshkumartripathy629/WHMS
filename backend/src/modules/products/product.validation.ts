import { z } from 'zod';
import { UnitType } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(150, 'Name must be at most 150 characters'),
  sku: z
    .string()
    .trim()
    .min(2, 'SKU must be at least 2 characters')
    .max(50, 'SKU must be at most 50 characters')
    .toUpperCase(),
  barcode: z.string().trim().max(50).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  categoryId: objectIdSchema.optional(),
  brandId: objectIdSchema.optional(),
  supplierId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  unitType: z.nativeEnum(UnitType).optional(),
  price: z.number().nonnegative().optional().nullable(),
  cost: z.number().nonnegative().optional().nullable(),
  isActive: z.boolean().optional()
});

export const updateProductSchema = createProductSchema.partial();

export const productIdParamsSchema = z.object({
  productId: objectIdSchema
});

export const productQuerySchema = z.object({
  categoryId: objectIdSchema.optional(),
  brandId: objectIdSchema.optional(),
  supplierId: objectIdSchema.optional(),
  warehouseId: objectIdSchema.optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().optional()
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductIdParams = z.infer<typeof productIdParamsSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
