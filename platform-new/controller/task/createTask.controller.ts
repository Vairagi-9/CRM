const createTaskController = ({ createTaskUsecase, ApiResponseHandler, asyncHandler, logger, serializeTaskDetail }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /tasks - create task request', { userId: user.id, role: user.role, requestId: res.locals.requestId });

    const task = await createTaskUsecase(req.body, user.id, user.permissions);

    logger.info('POST /tasks - task created', { taskId: task?.id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.created(res, serializeTaskDetail(task), 'Task created successfully');
  });
};

export default createTaskController;
