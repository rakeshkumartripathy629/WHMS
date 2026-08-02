import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'Invalid id');

export const upsertSettingSchema = z.object({
  key: z.string().trim().min(2).max(100).regex(/^[a-zA-Z0-9._-]+$/, 'Invalid key format'),
  group: z.string().trim().min(2).max(50).default('general'),
  value: z.unknown(),
  label: z.string().trim().max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  isSecret: z.boolean().optional()
});

export const updateSettingSchema = z.object({
  value: z.unknown(),
  label: z.string().trim().max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  isSecret: z.boolean().optional()
});

export const settingKeyParamsSchema = z.object({
  key: z.string().trim().min(1).max(100)
});

export const settingGroupParamsSchema = z.object({
  group: z.string().trim().min(1).max(50)
});

export const settingParamsSchema = z.object({
  settingId: objectIdSchema
});

export const settingQuerySchema = z.object({
  group: z.string().trim().optional(),
  includeSecrets: z.coerce.boolean().optional()
});

export type UpsertSettingInput = z.infer<typeof upsertSettingSchema>;
export type UpdateSettingInput = z.infer<typeof updateSettingSchema>;
export type SettingKeyParams = z.infer<typeof settingKeyParamsSchema>;
export type SettingGroupParams = z.infer<typeof settingGroupParamsSchema>;
export type SettingParams = z.infer<typeof settingParamsSchema>;
export type SettingQuery = z.infer<typeof settingQuerySchema>;
