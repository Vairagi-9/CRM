const listAnnouncementsController = ({
  listAnnouncementsUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    logger.info('GET /announcements - list announcements request', {
      userId: user.id,
      role: user.role,
      query: req.query,
      requestId: res.locals.requestId,
    });

    const filters = {
      search: req.query.search,
      priority: req.query.priority,
      ...paginationParams,
      sortBy:
        paginationParams.sortBy === 'createdAt'
          ? 'created_at'
          : paginationParams.sortBy === 'updatedAt'
            ? 'updated_at'
            : paginationParams.sortBy,
    };

    const result = await listAnnouncementsUsecase(filters, user);

    logger.info('GET /announcements - announcements returned', {
      userId: user.id,
      count: result.announcements.length,
      total: result.pagination.total,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      result.announcements,
      'Announcements fetched successfully',
      { pagination: result.pagination },
    );
  });
};

export default listAnnouncementsController;
