const markAllAsReadController = ({ markAllAsReadUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('PATCH /api/notifications/read-all', {
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const result = await markAllAsReadUsecase(user.id);

    return ApiResponseHandler.success(res, result, 'All notifications marked as read');
  });
};

export default markAllAsReadController;
