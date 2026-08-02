import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createBrandSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name must be at most 100 characters'),
  code: z.string().trim().min(2, 'Code must be at least 2 characters').max(20, 'Code must be at most 20 characters').toUpperCase(),
  description: z.string().trim().max(1000).optional(),
  logoUrl: z.string().url('Invalid logo URL').optional().nullable(),
  website: z.string().url('Invalid website URL').optional().nullable(),
  isActive: z.boolean().optional()
});

export const updateBrandSchema = createBrandSchema.partial();

export const brandIdParamsSchema = z.object({
  brandId: objectIdSchema
});

export const brandQuerySchema = z.object({
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().optional()
});

export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type UpdateBrandInput = z.infer<typeof updateBrandSchema>;
export type BrandIdParams = z.infer<typeof brandIdParamsSchema>;
export type BrandQuery = z.infer<typeof brandQuerySchema>;