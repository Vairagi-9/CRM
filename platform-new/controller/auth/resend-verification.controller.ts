const resendVerificationController = ({ resendVerificationUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('POST /auth/resend-verification - request', { requestId: res.locals.requestId });

    const result = await resendVerificationUsecase({ email: req.body.email });

    return ApiResponseHandler.success(res, result, result.message);
  });
};

export default resendVerificationController;
