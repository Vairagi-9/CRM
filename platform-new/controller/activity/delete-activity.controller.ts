const deleteActivityController = ({ deleteActivityUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { activityId, activityIds, force: bodyForce } = req.body || {};
    const queryForce = req.query.force === 'true';
    const force = bodyForce || queryForce;

    const isBulkDelete = Array.isArray(activityIds) && activityIds.length > 0;
    const targetIds = isBulkDelete ? activityIds : activityId;

    logger.info(`${isBulkDelete ? 'Bulk' : 'Single'} delete activity request`, { 
      userId: user.id, 
      activityId: isBulkDelete ? undefined : activityId,
      activityCount: isBulkDelete ? activityIds.length : 1,
      force,
      role: user.role, 
      requestId: res.locals.requestId 
    });

    const result = await deleteActivityUsecase(targetIds, user.id, user.permissions, force);

    if (result.isBulk) {
      const statusCode = result.results.summary.deleted > 0 ? 200 : 
                        result.results.summary.unauthorized > 0 ? 403 : 
                        result.results.summary.notFound > 0 ? 404 : 400;

      return res.status(statusCode).json({
        success: result.results.summary.deleted > 0,
        message: result.message,
        data: {
          summary: result.results.summary,
          successful: result.results.successful,
          failed: result.results.failed,
          notFound: result.results.notFound,
          unauthorized: result.results.unauthorized,
        },
        meta: {
          isBulk: true,
          requestId: res.locals.requestId,
        }
      });
    }

    const meta = result.deletionInfo ? {
      deletionInfo: {
        activityId: result.deletionInfo.activityId,
        activityName: result.deletionInfo.activityName,
        projectId: result.deletionInfo.projectId,
        projectName: result.deletionInfo.projectName,
        deletedBy: result.deletionInfo.deletedBy,
        deletedAt: result.deletionInfo.deletedAt,
        relatedDataCleaned: result.deletionInfo.relatedDataCleaned,
        wasForced: result.deletionInfo.wasForced
      },
      isBulk: false,
      requestId: res.locals.requestId
    } : { isBulk: false, requestId: res.locals.requestId };

    return ApiResponseHandler.success(res, null, result.message, meta);
  });
};

export default deleteActivityController;
