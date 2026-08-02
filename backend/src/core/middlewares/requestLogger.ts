import type { NextFunction, Request, Response } from 'express';
import morgan from 'morgan';
import { logger } from '@config/logger';
import crypto from 'node:crypto';

morgan.token('request-id', (req: Request) => (req as { requestId?: string }).requestId ?? '-');
morgan.token('user-id', (req: Request) => {
  const user = (req as { user?: { id: string } }).user;
  return user?.id ?? '-';
});

export const httpRequestLogger = morgan(
  ':remote-addr :method :url :status :response-time ms - :res[content-length] bytes [req :request-id] [user :user-id]',
  {
    stream: {
      write: (message: string) => logger.info(message.trim())
    },
    skip: (_req: Request, res: Response) => res.statusCode >= 500
  }
);

export function assignRequestId(req: Request, _res: Response, next: NextFunction): void {
  (req as { requestId?: string }).requestId = crypto.randomUUID();
  next();
}
