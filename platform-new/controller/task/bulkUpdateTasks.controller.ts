const bulkUpdateTasksController = ({ bulkUpdateTasksUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { taskIds, ...updates } = req.body;

    logger.info('POST /tasks/bulk/update - bulk update request', { count: taskIds?.length, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const result = await bulkUpdateTasksUsecase(taskIds, updates, user.id, user.permissions);

    logger.info('POST /tasks/bulk/update - bulk update done', { updated: result.updated, failed: result.failed.length, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(
      res,
      result,
      `Bulk update completed: ${result.updated} tasks updated, ${result.failed.length} failed`
    );
  });
};

export default bulkUpdateTasksController;
