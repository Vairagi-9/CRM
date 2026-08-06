const listCommentsController = ({ listCommentsUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    logger.info('GET /api/comments - list comments request', {
      userId: user.id,
      role: user.role,
      query: req.query,
      requestId: res.locals.requestId,
    });

    const filters = {
      entity_name: req.query.entity_name,
      entity_id: req.query.entity_id,
      ...paginationParams,
      sortBy: paginationParams.sortBy === 'createdAt' ? 'created_at' : paginationParams.sortBy,
      sortOrder: req.query.sortOrder === 'desc' ? 'desc' : 'asc',
    };

    const result = await listCommentsUsecase(filters, user.id, user.permissions, user.role);

    logger.info('GET /api/comments - comments returned', {
      userId: user.id,
      count: result.comments.length,
      total: result.pagination.total,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result.comments, 'Comments fetched successfully', {
      pagination: result.pagination,
    });
  });
};

export default listCommentsController;
