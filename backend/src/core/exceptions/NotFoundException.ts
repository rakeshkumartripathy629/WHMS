import { StatusCodes } from 'http-status-codes';
import { AppError } from '@core/exceptions/AppError';

export class NotFoundException extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, StatusCodes.NOT_FOUND);
  }
}
