import { RedisStore } from 'rate-limit-redis';

const rateLimiterMiddlewareFactory = ({ rateLimit, redis }: any) => {

  const makeStore = (prefix: string) => new RedisStore({
    sendCommand: (...args: string[]) => redis.call(...args),
    prefix,
  });

  const makeHandler = (message: string) => (_req: any, res: any) => {
    res.status(429).json({
      success: false,
      message,
      errors: null,
    });
  };

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: makeStore('rl:api:'),
    handler: makeHandler('Too many requests, please try again later.'),
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: makeStore('rl:auth:'),
    handler: makeHandler('Too many login attempts, please try again after 15 minutes.'),
  });

  const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: makeStore('rl:reset:'),
    handler: makeHandler('Too many password reset attempts, please try again after an hour.'),
  });

  const contactImportLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: makeStore('rl:contacts:import:'),
    handler: makeHandler('Too many contact import requests, please try again after a minute.'),
  });

  const projectImportLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: makeStore('rl:projects:import:'),
    handler: makeHandler('Too many project import requests, please try again after a minute.'),
  });

  return { apiLimiter, authLimiter, passwordResetLimiter, contactImportLimiter, projectImportLimiter };
};

export default rateLimiterMiddlewareFactory;
