const errorMiddleware = ({ AppError, ApiResponseHandler, getRequestLogger }: any) => {
  const errorHandler = (err: any, req: any, res: any, next: any) => {
    const logger = getRequestLogger(res.locals.requestId);

    let statusCode = 500;
    let message = 'Internal server error';
    let code = 'INTERNAL_ERROR';

    if (err instanceof AppError) {
      statusCode = err.statusCode;
      message = err.message;
      code = err.code || 'APP_ERROR';
    } else if (err?.name === 'MulterError') {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = err.message || 'Invalid upload request';
    }

    logger.error(`${statusCode} - ${message}`, {
      error: err.message,
      stack: err.stack,
      code,
    });

    return ApiResponseHandler.error(res, statusCode, message, undefined);
  };

  return { errorHandler };
};

export default errorMiddleware;
