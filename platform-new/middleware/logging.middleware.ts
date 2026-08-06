const loggingMiddleware = ({ uuidv4, logger }: any) => {
  const sensitiveFields = ['password', 'confirmPassword', 'currentPassword', 'newPassword', 'token', 'refreshToken'];

  const sanitizeBody = (body: any): any => {
    if (!body) return body;
    const sanitized = { ...body };
    sensitiveFields.forEach((field) => {
      if (sanitized[field]) sanitized[field] = '[REDACTED]';
    });
    return sanitized;
  };

  const requestLogger = (req: any, res: any, next: any) => {
    const requestId = uuidv4();
    res.locals.requestId = requestId;

    logger.info(`${req.method} ${req.url}`, {
      requestId,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      body: req.method !== 'GET' ? sanitizeBody(req.body) : undefined,
      query: req.query,
      params: req.params,
    });

    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      logger.info(`${res.statusCode} ${req.method} ${req.url} - ${duration}ms`, {
        requestId,
        statusCode: res.statusCode,
        duration,
      });
    });

    next();
  };

  return { requestLogger };
};

export default loggingMiddleware;
