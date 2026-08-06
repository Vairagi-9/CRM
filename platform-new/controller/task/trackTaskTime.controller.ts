const trackTaskTimeController = ({ trackTaskTimeUsecase, ApiResponseHandler, asyncHandler, logger, serializeTaskDetail }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { timeSpent } = req.body;

    logger.info('POST /tasks/:id/track-time - track time request', { taskId: id, timeSpent, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const task = await trackTaskTimeUsecase(id, Number(timeSpent), user.id, user.permissions);

    logger.info('POST /tasks/:id/track-time - time tracked', { taskId: id, timeSpent, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, serializeTaskDetail(task), 'Time tracked successfully');
  });
};

export default trackTaskTimeController;
