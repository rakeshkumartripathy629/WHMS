import { z } from 'zod';
import { ReservationStatus } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

const reservationItemSchema = z.object({
  productId: objectIdSchema,
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const createReservationSchema = z.object({
  reservationNumber: z
    .string()
    .trim()
    .min(3, 'Reservation number must be at least 3 characters')
    .max(50, 'Reservation number must be at most 50 characters'),
  warehouseId: objectIdSchema,
  customerId: objectIdSchema.optional(),
  items: z.array(reservationItemSchema).min(1, 'At least one reservation item is required'),
  status: z.nativeEnum(ReservationStatus).optional(),
  expiresAt: z.coerce.date().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable()
});

export const updateReservationSchema = createReservationSchema.partial();

export const reservationIdParamsSchema = z.object({
  reservationId: objectIdSchema
});

export const reservationQuerySchema = z.object({
  warehouseId: objectIdSchema.optional(),
  customerId: objectIdSchema.optional(),
  status: z.nativeEnum(ReservationStatus).optional(),
  search: z.string().trim().optional()
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type UpdateReservationInput = z.infer<typeof updateReservationSchema>;
export type ReservationIdParams = z.infer<typeof reservationIdParamsSchema>;
export type ReservationQuery = z.infer<typeof reservationQuerySchema>;
