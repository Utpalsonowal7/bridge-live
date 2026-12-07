import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../utils/api-error.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) return next(error);

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    error = new ApiError(400, 'Request body is not valid JSON', { code: 'invalid_json' });
  }

  const apiError = error instanceof ApiError
    ? error
    : new ApiError(500, 'An unexpected server error occurred', {
        code: 'internal_server_error',
        cause: error,
      });

  if (apiError.statusCode >= 500) console.error('API request failed:', apiError);
  return response.status(apiError.statusCode).json({
    success: false,
    statusCode: apiError.statusCode,
    code: apiError.code,
    message: apiError.message,
    ...(apiError.details === undefined ? {} : { details: apiError.details }),
  });
};
