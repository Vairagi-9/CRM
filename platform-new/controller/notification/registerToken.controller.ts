const registerTokenController = ({ registerTokenUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { fcmToken } = req.body;

    logger.info('POST /api/notifications/register-token', { userId: user.id, requestId: res.locals.requestId });

    await registerTokenUsecase(user.id, fcmToken);

    return ApiResponseHandler.success(res, null, 'Token registered');
  });
};

export default registerTokenController;
