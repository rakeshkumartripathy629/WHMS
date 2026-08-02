import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createSupplierSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(150, 'Company name must be at most 150 characters'),
  contactName: z.string().trim().max(100).optional().nullable(),
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  phone: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  warehouseId: objectIdSchema.optional(),
  isActive: z.boolean().optional()
});

export const updateSupplierSchema = createSupplierSchema.partial();

export const supplierIdParamsSchema = z.object({
  supplierId: objectIdSchema
});

export const supplierQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().optional()
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type SupplierIdParams = z.infer<typeof supplierIdParamsSchema>;
export type SupplierQuery = z.infer<typeof supplierQuerySchema>;
