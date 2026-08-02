import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const analyticsQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  period: z.enum(['day', 'week', 'month']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
