import type { NextFunction, Request, Response } from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import { BadRequestException } from '@core/exceptions/BadRequestException';

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizePrototypePollution(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePrototypePollution(item));
  }

  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (PROTOTYPE_KEYS.has(key)) {
        throw new BadRequestException(`Forbidden property key: ${key}`);
      }
      result[key] = sanitizePrototypePollution(val);
    }
    return result;
  }

  return value;
}

export function sanitizeRequest(req: Request, _res: Response, next: NextFunction): void {
  try {
    req.body = sanitizePrototypePollution(req.body) as typeof req.body;
    mongoSanitize.sanitize(req.body);
    mongoSanitize.sanitize(req.params);
    mongoSanitize.sanitize(req.query);
    next();
  } catch (error) {
    next(error);
  }
}
