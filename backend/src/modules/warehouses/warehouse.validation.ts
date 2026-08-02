import { z } from 'zod';
import { WarehouseStatus, WarehouseType } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

const addressSchema = z.object({
  street: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(100).optional()
});

const capacitySchema = z.object({
  total: z.number().min(0).optional(),
  used: z.number().min(0).optional(),
  unit: z.string().trim().max(20).optional()
});

export const createWarehouseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(200, 'Name must be at most 200 characters'),
  type: z.nativeEnum(WarehouseType).optional(),
  status: z.nativeEnum(WarehouseStatus).optional(),
  description: z.string().trim().max(1000).optional(),
  address: addressSchema.optional(),
  phone: z
    .string()
    .regex(/^[+\d][\d\s-]{6,19}$/, 'Invalid phone number')
    .optional()
    .or(z.literal('')),
  email: z.string().email('Invalid email address').max(254).trim().toLowerCase().optional().or(z.literal('')),
  managerId: objectIdSchema.optional().or(z.literal('')),
  capacity: capacitySchema.optional(),
  totalBins: z.number().int().min(0).optional(),
  isDefault: z.boolean().optional()
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export const warehouseIdParamsSchema = z.object({
  warehouseId: objectIdSchema
});

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
export type WarehouseIdParams = z.infer<typeof warehouseIdParamsSchema>;
