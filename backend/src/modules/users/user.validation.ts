import { z } from 'zod';
import { env } from '@config/env';
import { Role } from '@shared/enums';

const objectIdSchema = z.string().length(24, 'Invalid id');

const passwordSchema = z
  .string()
  .min(
    env.security.passwordMinLength,
    `Password must be at least ${env.security.passwordMinLength} characters`
  )
  .max(128)
  .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),

  email: z.string().email('Invalid email address').trim().toLowerCase(),

  password: passwordSchema,

  role: z.nativeEnum(Role).optional(),

  warehouseId: objectIdSchema.optional(),

  phone: z
    .union([
      z
        .string()
        .trim()
        .regex(/^[+\d][\d\s-]{6,19}$/, 'Invalid phone number'),
      z.literal('')
    ])
    .optional(),

  isActive: z.boolean().optional()
});

export const updateUserSchema = createUserSchema.partial();

export const userIdParamsSchema = z.object({
  userId: objectIdSchema
});

export const userQuerySchema = z.object({
  role: z.nativeEnum(Role).optional(),

  isActive: z.preprocess((value) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  }, z.boolean().optional()),

  search: z.string().trim().optional(),

  page: z.coerce.number().default(1),

  limit: z.coerce.number().default(20)
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type UserQuery = z.infer<typeof userQuerySchema>;
