const setNewPasswordController = ({ setNewPasswordUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /auth/set-new-password - request', { userId: user.id, requestId: res.locals.requestId });

    await setNewPasswordUsecase({
      userId: user.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
      currentSessionId: user.current_session_id,
    });

    return ApiResponseHandler.success(res, null, 'Password updated successfully');
  });
};

export default setNewPasswordController;
