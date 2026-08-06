const updateActivityController = ({ updateActivityUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { activityId } = req.params;

    logger.info('PATCH /activities/:activityId - update activity request', { 
      userId: user.id, 
      activityId,
      role: user.role, 
      requestId: res.locals.requestId 
    });

    const result = await updateActivityUsecase(activityId, req.body, user.id, user.permissions);

    const meta = result.changes ? {
      changes: {
        hasChanges: result.changes.hasChanges,
        changedFields: result.changes.changedFields,
        fieldsUpdated: result.changes.changedFields.length
      }
    } : undefined;

    logger.info('PATCH /activities/:activityId - activity updated', { 
      activityId: result.activity?.id, 
      userId: user.id, 
      requestId: res.locals.requestId 
    });

    return ApiResponseHandler.success(res, result.activity, result.message, meta);
  });
};

export default updateActivityController;