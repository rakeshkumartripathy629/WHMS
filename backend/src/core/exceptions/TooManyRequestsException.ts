import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';

export class TooManyRequestsException extends AppError {
  constructor(message = 'Too many requests, please try again later') {
    super(message, StatusCodes.TOO_MANY_REQUESTS);
  }
}
