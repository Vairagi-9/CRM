const getTaskStatisticsController = ({ getTaskStatisticsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { project_id } = req.query;

    logger.info('GET /tasks/statistics - statistics request', { userId: user.id, role: user.role, project_id, requestId: res.locals.requestId });

    const statistics = await getTaskStatisticsUsecase(user.id, user.permissions, project_id);

    logger.info('GET /tasks/statistics - statistics returned', { userId: user.id, total: statistics?.total, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, statistics, 'Task statistics fetched successfully');
  });
};

export default getTaskStatisticsController;
