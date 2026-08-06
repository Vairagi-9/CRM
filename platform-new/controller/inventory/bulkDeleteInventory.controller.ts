const bulkDeleteInventoryController = ({ bulkDeleteInventoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { inventoryIds } = req.body;
    logger.info('DELETE /inventory - bulk delete request', {
      count: inventoryIds?.length,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteInventoryUsecase(inventoryIds);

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

export default bulkDeleteInventoryController;
