const listActivitiesController = ({ listActivitiesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const projectId = req.params.projectId as string;
    const userId = user.id;
    const userPermissions = user.permissions || [];

    logger.info('GET /projects/:projectId/activities - list activities request', { 
      userId, 
      projectId,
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
      
      created_by: req.query.created_by as string,
      search: req.query.search as string,
    };

    // STEP 2: Call use case with user info for permission-based filtering
    const result = await listActivitiesUsecase(projectId, filters, userId, userPermissions);

    logger.info('GET /projects/:projectId/activities - activities retrieved', { 
      userId, 
      projectId,
      total: result.meta.total,
      returned: result.data.length,
      requestId: res.locals.requestId 
    });

    // STEP 3: Send response (platform-new pattern with ApiResponseHandler)
    return ApiResponseHandler.success(res, result, 'Activities retrieved successfully');
  });
};

export default listActivitiesController;
