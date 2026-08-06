const getTicketStatisticsController = ({ getTicketStatisticsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { project_id } = req.query;

    logger.info('GET /api/ticketStatistics - statistics request', { userId: user.id, role: user.role, project_id, requestId: res.locals.requestId });

    const statistics = await getTicketStatisticsUsecase(user.id, user.role, user.permissions, project_id);

    logger.info('GET /api/ticketStatistics - statistics returned', { userId: user.id, total: statistics?.total, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, statistics, 'Ticket statistics fetched successfully');
  });
};

export default getTicketStatisticsController;
