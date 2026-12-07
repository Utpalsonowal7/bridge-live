import type { Response } from 'express';

export class ApiResponse<T> {
  readonly success: boolean;

  constructor(
    readonly statusCode: number,
    readonly message: string,
    readonly data: T,
  ) {
    this.success = statusCode < 400;
  }
}

export function sendApiResponse<T>(
  response: Response,
  statusCode: number,
  data: T,
  message = 'Success',
): Response {
  return response.status(statusCode).json(new ApiResponse(statusCode, message, data));
}
