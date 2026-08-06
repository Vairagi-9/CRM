import { verifyAccessToken } from '../utils/jwt';
import { Database } from '../config/db';
import { cacheGet, cacheSet, cacheDel, redis } from '../config/redis';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError, AuthenticationError, AuthorizationError, NotFoundError } from '../utils/errors';
import { ApiResponseHandler } from '../utils/apiResponse';
import { getRequestLogger, logger } from '../utils/logger';
import { validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import rateLimit from 'express-rate-limit';

import authMiddlewareFactory from './auth.middleware';
import authorizationMiddlewareFactory from './authorization.middleware';
import errorMiddlewareFactory from './error.middleware';
import loggingMiddlewareFactory from './logging.middleware';
import rateLimiterMiddlewareFactory from './rateLimiter.middleware';
import validationMiddlewareFactory from './validation.middleware';
import { userModel } from '../models';

const { authenticate, optionalAuthenticate } = authMiddlewareFactory({
  verifyAccessToken,
  userModel,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  logger,
});

const { isAuthorized, isAuthorizedAny, isResourceOwner } = authorizationMiddlewareFactory({
  AuthorizationError,
});

const { errorHandler } = errorMiddlewareFactory({
  AppError,
  ApiResponseHandler,
  getRequestLogger,
});

const { requestLogger } = loggingMiddlewareFactory({
  uuidv4,
  logger,
});


const { apiLimiter, authLimiter, passwordResetLimiter, contactImportLimiter, projectImportLimiter } = rateLimiterMiddlewareFactory({
  rateLimit,
  redis,
});

const { validate } = validationMiddlewareFactory({
  validationResult,
  ApiResponseHandler,
});

export {
  authenticate,
  optionalAuthenticate,
  isAuthorized,
  isAuthorizedAny,
  isResourceOwner,
  errorHandler,
  requestLogger,
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  contactImportLimiter,
  projectImportLimiter,
  validate,
};
