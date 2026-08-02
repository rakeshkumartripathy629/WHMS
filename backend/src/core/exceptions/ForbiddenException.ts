import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';

export class ForbiddenException extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, StatusCodes.FORBIDDEN);
  }
}
