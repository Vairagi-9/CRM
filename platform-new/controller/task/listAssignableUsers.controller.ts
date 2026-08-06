const listAssignableUsersController = ({ listAssignableUsersUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (_req: any, res: any) => {
    logger.info('GET /tasks/assignees - list assignable users request', { requestId: res.locals.requestId });
    const users = await listAssignableUsersUsecase();
    logger.info('GET /tasks/assignees - users returned', { count: users.length, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, users, 'Assignable users fetched successfully');
  });
};

export default listAssignableUsersController;
