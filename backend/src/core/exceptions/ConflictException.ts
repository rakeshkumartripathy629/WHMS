import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';

export class ConflictException extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, StatusCodes.CONFLICT);
  }
}
