const logoutController = ({ ApiResponseHandler, asyncHandler, userModel, redis, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    if (user?.id && user?.current_session_id) {
      try {
        await userModel.removeSession(user.id, user.current_session_id);
        await redis.del(`session:${user.id}:${user.current_session_id}`);
      } catch (error) {
        logger.warn('Failed to remove session during logout', { userId: user.id, error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    return ApiResponseHandler.success(res, null, 'Logged out successfully');
  });
};

export default logoutController;
