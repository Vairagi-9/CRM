const getReportExportController = ({
  getReportExportUsecase,
  asyncHandler,
  ApiResponseHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const filters = {
      search: req.query.search,
      status: req.query.status,
      minAchievementPercent:
        req.query.minAchievementPercent != null ? Number(req.query.minAchievementPercent) : undefined,
      maxAchievementPercent:
        req.query.maxAchievementPercent != null ? Number(req.query.maxAchievementPercent) : undefined,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
    };

    const report = await getReportExportUsecase(req.params.id, filters);

    return ApiResponseHandler.success(
      res,
      report,
      "Full report export fetched successfully",
    );
  });
};

export default getReportExportController;
