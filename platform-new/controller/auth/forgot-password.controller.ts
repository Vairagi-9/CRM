const forgotPasswordController = ({ forgotPasswordUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const baseUrl = process.env.FRONTEND_URL || req.get('origin') || '';

    logger.info('POST /auth/forgot-password - request', { email: req.body.email, requestId: res.locals.requestId });

    await forgotPasswordUsecase({
      email: req.body.email,
      baseUrl,
    });

    return ApiResponseHandler.success(res, null, 'If the email exists, a reset link has been sent.');
  });
};

export default forgotPasswordController;
