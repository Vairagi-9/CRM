const markAsReadController = ({ markAsReadUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('PATCH /api/notifications/:id/read', { userId: user.id, notificationId: id, requestId: res.locals.requestId });

    const notification = await markAsReadUsecase(id, user.id);

    if (!notification) {
      return ApiResponseHandler.notFound(res, 'Notification not found');
    }

    return ApiResponseHandler.success(res, notification);
  });
};

export default markAsReadController;