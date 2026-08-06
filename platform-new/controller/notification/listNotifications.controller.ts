const listNotificationsController = ({ getUserNotificationsUsecase, ApiResponseHandler, asyncHandler, getPaginationParams, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { page, limit } = getPaginationParams(req.query);
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;

    logger.info('GET /api/notifications', { userId: user.id, requestId: res.locals.requestId });

    const result = await getUserNotificationsUsecase(user.id, page, limit, type);

    return ApiResponseHandler.success(res, result);
  });
};

export default listNotificationsController;