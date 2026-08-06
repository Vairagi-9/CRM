import { Response } from 'express';
import { ApiResponse, ApiError, PaginationMeta } from '../types/common.types';

export class ApiResponseHandler {
  static success<T>(
    res: Response,
    data?: T,
    message?: string,
    meta?: { pagination?: PaginationMeta; statusCounts?: Record<string, number>; [key: string]: unknown },
  ): Response {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
      meta: { ...meta, requestId: res.locals.requestId },
    };
    return res.status(200).json(response);
  }

  static created<T>(res: Response, data?: T, message: string = 'Resource created successfully'): Response {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
      meta: { requestId: res.locals.requestId },
    };
    return res.status(201).json(response);
  }

  static error(res: Response, statusCode: number = 500, message: string = 'Internal server error', errors?: ApiError[]): Response {
    const response: ApiResponse = {
      success: false,
      message,
      errors,
      meta: { requestId: res.locals.requestId },
    };
    return res.status(statusCode).json(response);
  }

  static badRequest(res: Response, message: string = 'Bad request', errors?: ApiError[]): Response {
    return this.error(res, 400, message, errors);
  }

  static unauthorized(res: Response, message: string = 'Unauthorized'): Response {
    return this.error(res, 401, message);
  }

  static forbidden(res: Response, message: string = 'Forbidden'): Response {
    return this.error(res, 403, message);
  }

  static notFound(res: Response, message: string = 'Resource not found'): Response {
    return this.error(res, 404, message);
  }

  static conflict(res: Response, message: string = 'Conflict'): Response {
    return this.error(res, 409, message);
  }

  static tooManyRequests(res: Response, message: string = 'Too many requests'): Response {
    return this.error(res, 429, message);
  }
}
                                                                                                  
