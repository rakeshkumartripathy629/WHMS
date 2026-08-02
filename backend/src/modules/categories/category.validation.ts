import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name must be at most 100 characters'),
  code: z.string().trim().min(2, 'Code must be at least 2 characters').max(20, 'Code must be at most 20 characters').toUpperCase(),
  description: z.string().trim().max(1000).optional(),
  parentId: objectIdSchema.optional().nullable(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
  imageUrl: z.string().url('Invalid image URL').optional().nullable()
});

export const updateCategorySchema = createCategorySchema.partial();

export const categoryIdParamsSchema = z.object({
  categoryId: objectIdSchema
});

export const categoryQuerySchema = z.object({
  parentId: objectIdSchema.optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().trim().optional()
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryIdParams = z.infer<typeof categoryIdParamsSchema>;
export type CategoryQuery = z.infer<typeof categoryQuerySchema>;