const resetPasswordController = ({ resetPasswordUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('POST /auth/reset-password - request', { requestId: res.locals.requestId });

    await resetPasswordUsecase({
      token: req.params.token,
      newPassword: req.body.newPassword,
    });

    return ApiResponseHandler.success(res, null, 'Password reset successfully');
  });
};

export default resetPasswordController;
