const assignTaskController = ({ assignTaskUsecase, ApiResponseHandler, asyncHandler, logger, serializeTaskDetail }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { assignToUserId } = req.body;

    logger.info('POST /tasks/:id/assign - assign task request', { taskId: id, assignToUserId, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const task = await assignTaskUsecase(id, assignToUserId, user.id, user.permissions);

    logger.info('POST /tasks/:id/assign - task assigned', { taskId: id, assignToUserId, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, serializeTaskDetail(task), 'Task assigned successfully');
  });
};

export default assignTaskController;
