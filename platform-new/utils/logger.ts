import winston from 'winston';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const consoleFormat = printf(({ level, message, timestamp, requestId, ...meta }) => {
  const rid = requestId ? `[${requestId}]` : '';
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} ${rid} ${level}: ${message}${metaStr}`;
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  transports: [
    // ❌ File logging disabled
    // new winston.transports.File({ filename: 'error.log', level: 'error' }),
    // new winston.transports.File({ filename: 'combined.log' }),

    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        consoleFormat
      ),
    }),
  ],
  exitOnError: false,
});

type LogMeta = Record<string, unknown>;

export const getRequestLogger = (requestId?: string) => ({
  info: (message: string, meta?: LogMeta) =>
    logger.info(message, { requestId, ...meta }),
  error: (message: string, meta?: LogMeta) =>
    logger.error(message, { requestId, ...meta }),
  warn: (message: string, meta?: LogMeta) =>
    logger.warn(message, { requestId, ...meta }),
  debug: (message: string, meta?: LogMeta) =>
    logger.debug(message, { requestId, ...meta }),
});