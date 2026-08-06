const setPasswordController = ({ setPasswordUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('POST /auth/set-password - request', { requestId: res.locals.requestId });

    const result = await setPasswordUsecase({
      token: req.body.token,
      newPassword: req.body.newPassword,
    });

    return ApiResponseHandler.success(res, result, 'Password set successfully');
  });
};

export default setPasswordController;
