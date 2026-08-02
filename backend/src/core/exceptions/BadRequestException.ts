import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';

export class BadRequestException extends AppError {
  constructor(message = 'Bad request', details?: unknown) {
    super(message, StatusCodes.BAD_REQUEST, { details });
  }
}
