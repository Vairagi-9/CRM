const updateTaskController = ({ updateTaskUsecase, ApiResponseHandler, asyncHandler, logger, serializeTaskDetail }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('PATCH /tasks/:id - update task request', { taskId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const task = await updateTaskUsecase(id, req.body, user.id, user.permissions, user.role);

    logger.info('PATCH /tasks/:id - task updated', { taskId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, serializeTaskDetail(task), 'Task updated successfully');
  });
};

export default updateTaskController;
