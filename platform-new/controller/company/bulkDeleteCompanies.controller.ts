const bulkDeleteCompaniesController = ({
  bulkDeleteCompaniesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("PATCH /companies/bulk-delete - request", {
      count: req.body.ids?.length,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteCompaniesUsecase(req.body.ids, user.id);

    const failureSummary = result.failed.reduce(
      (summary: Record<string, number>, entry: { id: string; reason: string }) => {
        summary[entry.reason] = (summary[entry.reason] ?? 0) + 1;
        return summary;
      },
      {} as Record<string, number>,
    );

    const summaryParts = [`${result.deleted} deleted`];
    Object.entries(failureSummary).forEach(([reason, count]) => {
      summaryParts.push(`${count} ${reason.toLowerCase()}`);
    });

    logger.info("PATCH /companies/bulk-delete - completed", {
      deleted: result.deleted,
      failed: result.failed.length,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      result,
      `Bulk soft delete completed: ${summaryParts.join(", ")}`,
    );
  });
};

export default bulkDeleteCompaniesController;
