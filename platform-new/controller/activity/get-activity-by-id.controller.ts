const getActivityByIdController = ({ getActivityByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { activityId } = req.params;

    logger.info('GET /activities/:activityId - get activity by id request', { 
      userId: user.id, 
      activityId,
      role: user.role,
      requestId: res.locals.requestId 
    });

    const result = await getActivityByIdUsecase(activityId, user.id, user.permissions);

    logger.info('GET /activities/:activityId - activity retrieved', { 
      activityId: result.id, 
      userId: user.id,
      activityName: result.name,
      projectId: result.project_id,
      requestId: res.locals.requestId 
    });

    return ApiResponseHandler.success(res, result, 'Activity retrieved successfully');
  });
};

export default getActivityByIdController;
