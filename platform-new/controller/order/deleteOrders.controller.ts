const deleteOrdersController = ({ deleteOrdersUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const orderIds = req.params.id ? [req.params.id] : req.body.orderIds;

    logger.info("DELETE /orders - delete request", {
      count: Array.isArray(orderIds) ? orderIds.length : 0,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const result = await deleteOrdersUsecase(orderIds, user.id, user.permissions);

    logger.info("DELETE /orders - delete completed", {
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
      `Order delete completed: ${summaryParts.join(", ")}`
    );
  });
};

export default deleteOrdersController;
