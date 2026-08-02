import { z } from 'zod';
import { env } from '@config/env';

const passwordSchema = z
  .string()
  .min(env.security.passwordMinLength, `Password must be at least ${env.security.passwordMinLength} characters`)
  .max(128)
  .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');

const emailSchema = z.string().email('Invalid email address').max(254).trim().toLowerCase();

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters')
    .trim(),
  email: emailSchema,
  password: passwordSchema,
  phone: z
    .string()
    .regex(/^[+\d][\d\s-]{6,19}$/, 'Invalid phone number')
    .optional()
    .or(z.literal(''))
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(128)
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional()
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1).optional()
});

export const verifyEmailSchema = z.object({
  token: z.string().min(20, 'Verification token is invalid')
});

export const resendVerificationSchema = z.object({
  email: emailSchema
});

export const forgotPasswordSchema = z.object({
  email: emailSchema
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20, 'Reset token is invalid'),
  password: passwordSchema
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, 'Current password is required').max(128),
  newPassword: passwordSchema
});

export const otpSendSchema = z.object({
  email: emailSchema,
  purpose: z.enum(['EMAIL_VERIFY', 'PASSWORD_RESET', 'LOGIN']).optional()
});

export const otpVerifySchema = z.object({
  email: emailSchema,
  purpose: z.enum(['EMAIL_VERIFY', 'PASSWORD_RESET', 'LOGIN']).optional(),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits')
});

export const revokeSessionSchema = z.object({
  sessionId: z.string().length(24, 'Invalid session id')
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type OtpSendInput = z.infer<typeof otpSendSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
