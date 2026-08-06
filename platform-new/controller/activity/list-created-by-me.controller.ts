const listCreatedByMeController = ({ listCreatedByMeUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const userId = user.id;

    logger.info('GET /activities/created-by-me - list created activities request', { 
      userId, 
      role: user.role, 
      requestId: res.locals.requestId 
    });

    // STEP 1: Extract filters from query params (platform folder pattern)
    // Pass entire query object - getPaginationParams will handle it in usecase
    const filters = {
      page: req.query.page as any,
      limit: req.query.limit as any,
      sortBy: req.query.sortBy as string,
      sortOrder: req.query.sortOrder as 'asc' | 'desc',
      
      project_id: req.query.project_id as string,
      search: req.query.search as string,
    };

    // STEP 2: Call use case
    const result = await listCreatedByMeUsecase(userId, filters);

    logger.info('GET /activities/created-by-me - activities retrieved', { 
      userId, 
      total: result.meta.total,
      returned: result.data.length,
      requestId: res.locals.requestId 
    });

    // STEP 3: Send response (platform-new pattern with ApiResponseHandler)
    return ApiResponseHandler.success(res, result, 'Activities created by you retrieved successfully');
  });
};

export default listCreatedByMeController;
