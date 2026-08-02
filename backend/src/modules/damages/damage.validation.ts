import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

const damageItemSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  reason: z.string().trim().max(255).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const createDamageSchema = z.object({
  damageNumber: z
    .string()
    .trim()
    .min(3, 'Damage number must be at least 3 characters')
    .max(50, 'Damage number must be at most 50 characters'),
  warehouseId: objectIdSchema,
  items: z.array(damageItemSchema).min(1, 'At least one damage item is required'),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const updateDamageSchema = createDamageSchema.partial();

export const damageIdParamsSchema = z.object({
  damageId: objectIdSchema
});

export const damageQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  search: z.string().trim().optional()
});

export type CreateDamageInput = z.infer<typeof createDamageSchema>;
export type UpdateDamageInput = z.infer<typeof updateDamageSchema>;
export type DamageIdParams = z.infer<typeof damageIdParamsSchema>;
export type DamageQuery = z.infer<typeof damageQuerySchema>;
