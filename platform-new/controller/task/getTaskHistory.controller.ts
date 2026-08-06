const getTaskHistoryController = ({ getTaskHistoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('GET /tasks/:id/history - history request', { taskId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const history = await getTaskHistoryUsecase(id, user.id, user.permissions, user.role);

    logger.info('GET /tasks/:id/history - history returned', { taskId: id, entries: history.history.length, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, history, 'Task history fetched successfully');
  });
};

export default getTaskHistoryController;
