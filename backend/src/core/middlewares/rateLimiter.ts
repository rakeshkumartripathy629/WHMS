import rateLimit from 'express-rate-limit';
import { env } from '@config/env';

export function createRateLimiter(options?: {
  windowMs?: number;
  max?: number;
  message?: string;
}) {
  return rateLimit({
    windowMs: options?.windowMs ?? env.security.rateLimitWindowMs,
    max: options?.max ?? env.security.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      statusCode: 429,
      message: options?.message ?? 'Too many requests, please try again later',
      timestamp: new Date().toISOString()
    }
  });
}

export const globalRateLimiter = createRateLimiter();
export const authRateLimiter = createRateLimiter({
  max: env.security.rateLimitAuthMax,
  message: 'Too many authentication attempts, please try again later'
});
