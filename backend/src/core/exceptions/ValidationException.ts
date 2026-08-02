import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';
import { ZodError } from 'zod';

export class ValidationException extends AppError {
  constructor(public readonly errors: Array<Record<string, unknown>>) {
    super('Validation failed', StatusCodes.UNPROCESSABLE_ENTITY, {
      details: errors
    });
  }

  static fromZod(error: ZodError): ValidationException {
    const errors = error.errors.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
      code: issue.code
    }));
    return new ValidationException(errors);
  }
}
