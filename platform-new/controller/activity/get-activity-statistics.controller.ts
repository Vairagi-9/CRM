const getActivityStatisticsController = ({ getActivityStatisticsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { projectId, dateFrom, dateTo, groupBy } = req.query;

    logger.info('GET /activities/statistics - get activity statistics request', { 
      userId: user.id, 
      projectId,
      dateFrom,
      dateTo,
      groupBy,
      role: user.role,
      requestId: res.locals.requestId 
    });

    const filters = {
      projectId: projectId as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      groupBy: groupBy as string || 'project',
    };

    const result = await getActivityStatisticsUsecase(filters, user.id, user.permissions);

    logger.info('GET /activities/statistics - statistics retrieved', { 
      userId: user.id,
      totalActivities: result.overview.total,
      requestId: res.locals.requestId 
    });

    return ApiResponseHandler.success(res, result, 'Activity statistics retrieved successfully');
  });
};

export default getActivityStatisticsController;
