const verifyEmailController = ({ verifyEmailUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /auth/verify-email - request', { requestId: res.locals.requestId });

    await verifyEmailUsecase({ token: req.params.token });

    return ApiResponseHandler.success(res, null, 'Email verified successfully');
  });
};

export default verifyEmailController;
