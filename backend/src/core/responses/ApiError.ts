export interface ApiErrorBody {
  success: false;
  statusCode: number;
  message: string;
  code?: string;
  details?: unknown;
  path: string;
  method: string;
  timestamp: string;
}

export function buildApiError(params: {
  statusCode: number;
  message: string;
  code?: string;
  details?: unknown;
  path: string;
  method: string;
}): ApiErrorBody {
  return {
    success: false,
    statusCode: params.statusCode,
    message: params.message,
    code: params.code,
    details: params.details,
    path: params.path,
    method: params.method,
    timestamp: new Date().toISOString()
  };
}
