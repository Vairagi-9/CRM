const bulkDeleteTasksController = ({ bulkDeleteTasksUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { taskIds } = req.body;

    logger.info('DELETE /tasks - delete request', {
      count: taskIds?.length,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteTasksUsecase(taskIds, user.id, user.permissions);

    logger.info('DELETE /tasks - delete completed', {
      deleted: result.deleted,
      failed: result.failed.length,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const failureSummary = result.failed.reduce((summary: Record<string, number>, entry: { id: string; reason: string }) => {
      summary[entry.reason] = (summary[entry.reason] ?? 0) + 1;
      return summary;
    }, {} as Record<string, number>);

    const summaryParts = [`${result.deleted} deleted`];
    Object.entries(failureSummary).forEach(([reason, count]) => {
      summaryParts.push(`${count} ${reason.toLowerCase()}`);
    });

    return ApiResponseHandler.success(
      res,
      result,
      `Bulk delete completed: ${summaryParts.join(', ')}`
    );
  });
};

export default bulkDeleteTasksController;
