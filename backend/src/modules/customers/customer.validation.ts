import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z.string().email('Invalid email address').trim().toLowerCase(),
  company: z.string().trim().max(150).optional().nullable(),
  phone: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  warehouseId: objectIdSchema.optional(),
  isActive: z.boolean().optional()
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const customerIdParamsSchema = z.object({
  customerId: objectIdSchema
});

export const customerQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().optional()
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CustomerIdParams = z.infer<typeof customerIdParamsSchema>;
export type CustomerQuery = z.infer<typeof customerQuerySchema>;
