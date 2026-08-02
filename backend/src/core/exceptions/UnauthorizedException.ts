import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';

export class UnauthorizedException extends AppError {
  constructor(message = 'Authentication required', code = 'UNAUTHORIZED') {
    super(message, StatusCodes.UNAUTHORIZED, { code });
  }
}
