import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';
import { ValidationException } from '@core/exceptions/ValidationException';
import { buildApiError } from '@core/responses/ApiError';
import { Logger } from '@config/logger';

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(StatusCodes.NOT_FOUND).json(
    buildApiError({
      statusCode: StatusCodes.NOT_FOUND,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      path: req.originalUrl,
      method: req.method
    })
  );
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
  let message = 'Internal server error';
  let code: string | undefined;
  let details: unknown;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    code = error.code;
    details = error.details;
  } else if (error instanceof ZodError) {
    const validation = ValidationException.fromZod(error);
    statusCode = validation.statusCode;
    message = validation.message;
    details = validation.details;
  } else if (error instanceof Error) {
    message = error.message;
  }

  const body = buildApiError({
    statusCode,
    message,
    code,
    details,
    path: req.originalUrl,
    method: req.method
  });

  if (statusCode >= 500) {
    Logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, error);
  } else {
    Logger.warn(`Request error on ${req.method} ${req.originalUrl}: ${message}`);
  }

  res.status(statusCode).json(body);
};
