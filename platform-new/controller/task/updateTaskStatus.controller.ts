const updateTaskStatusController = ({ updateTaskStatusUsecase, ApiResponseHandler, asyncHandler, logger, serializeTaskDetail }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { status, reopen_reason } = req.body;
    console.log("REOPEN REASON RECEIVED in body:", reopen_reason, req.body);

    logger.info('PATCH /tasks/:id/status - update status request', { taskId: id, status, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const task = await updateTaskStatusUsecase(id, status, user.id, user.permissions, user.role, reopen_reason);

    logger.info('PATCH /tasks/:id/status - status updated', { taskId: id, status, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, serializeTaskDetail(task), 'Task status updated successfully');
  });
};

export default updateTaskStatusController;
