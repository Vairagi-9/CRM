const getTaskByIdController = ({ getTaskByIdUsecase, ApiResponseHandler, asyncHandler, logger, serializeTaskDetail }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('GET /tasks/:id - get task request', { taskId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const task = await getTaskByIdUsecase(id, user.id, user.permissions, user.role);

    logger.info('GET /tasks/:id - task returned', { taskId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, serializeTaskDetail(task), 'Task fetched successfully');
  });
};

export default getTaskByIdController;
