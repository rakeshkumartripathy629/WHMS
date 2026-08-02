import type { PaginationMeta } from '@core/interfaces/request.types';

export interface ApiResponseBody<T> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
  timestamp: string;
}

export class ApiResponse {
  static success<T>(
    data: T,
    message = 'Request completed successfully',
    statusCode = 200,
    meta?: PaginationMeta
  ): ApiResponseBody<T> {
    return {
      success: true,
      statusCode,
      message,
      data,
      meta,
      timestamp: new Date().toISOString()
    };
  }
}
