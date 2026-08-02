import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const notificationIdParamsSchema = z.object({
  notificationId: objectIdSchema
});

export const notificationQuerySchema = z.object({
  unreadOnly: z.coerce.boolean().optional()
});

export type NotificationIdParams = z.infer<typeof notificationIdParamsSchema>;
export type NotificationQuery = z.infer<typeof notificationQuerySchema>;
