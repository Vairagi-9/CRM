const createActivityController = ({ createActivityUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const projectId = req.params.projectId;

    logger.info('POST /projects/:projectId/activities - create activity request', { 
      userId: user.id, 
      projectId,
      role: user.role, 
      requestId: res.locals.requestId 
    });

    // Check if any data provided
    if (!req.body || Object.keys(req.body).length === 0) {
      logger.warn('POST /projects/:projectId/activities - no data provided', {
        userId: user.id,
        projectId,
        requestId: res.locals.requestId
      });
      return ApiResponseHandler.badRequest(res, 'No activity data provided');
    }

    const result = await createActivityUsecase(req.body, projectId, user.id, user.permissions);

    const meta = result.autoAssigned && Object.keys(result.autoAssigned).length > 0 
      ? { 
          autoAssigned: result.autoAssigned,
          autoAssignedCount: Object.keys(result.autoAssigned).length
        } 
      : undefined;

    logger.info('POST /projects/:projectId/activities - activity created', { 
      activityId: result.activity?.id, 
      userId: user.id, 
      projectId,
      requestId: res.locals.requestId 
    });

    return ApiResponseHandler.created(res, result.activity, 'Activity created successfully', meta);
  });
};

export default createActivityController;
