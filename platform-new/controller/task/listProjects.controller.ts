const listProjectsController = ({ listProjectsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /tasks/projects - list projects request', { requestId: res.locals.requestId });
    const projects = await listProjectsUsecase(req.user.id, req.user.permissions ?? []);
    logger.info('GET /tasks/projects - projects returned', { count: projects.length, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, projects, 'Projects fetched successfully');
  });
};

export default listProjectsController;
