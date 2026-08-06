const validationMiddleware = ({ validationResult, ApiResponseHandler }: any) => {
  const validate = (validations: any[]) =>
    async (req: any, res: any, next: any) => {
      await Promise.all(validations.map((v) => v.run(req)));

      const errors = validationResult(req);

      if (errors.isEmpty()) return next();

      const formattedErrors = errors.array().map((err: any) => ({
        field: err.type === 'field' ? err.path : 'unknown',
        message: err.msg,
      }));

      const errorMessage = formattedErrors.length === 1 
        ? formattedErrors[0].message 
        : 'Validation failed';

      return ApiResponseHandler.badRequest(res, errorMessage, formattedErrors);
    };

  return { validate };
};

export default validationMiddleware;
