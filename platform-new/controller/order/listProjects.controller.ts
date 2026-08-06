const listProjectsController = ({ listOrderProjectsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info("GET /orders/projects - list order projects request", { requestId: res.locals.requestId });

    const projects = await listOrderProjectsUsecase(user.id, user.permissions);

    logger.info("GET /orders/projects - projects returned", { count: projects.length, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, projects, "Order projects fetched successfully");
  });
};

export default listProjectsController;
