const getReportProjectSummaryController = ({
  getReportProjectSummaryUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const paginationParams = getPaginationParams(req.query);
    const filters = {
      search: req.query.search,
      status: req.query.status,
      minAchievementPercent:
        req.query.minAchievementPercent != null ? Number(req.query.minAchievementPercent) : undefined,
      maxAchievementPercent:
        req.query.maxAchievementPercent != null ? Number(req.query.maxAchievementPercent) : undefined,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
      ...paginationParams,
    };

    const { target, projects, pagination } = await getReportProjectSummaryUsecase(
      req.params.id,
      filters,
    );

    return ApiResponseHandler.success(
      res,
      {
        target,
        projects,
      },
      "Report project summary fetched successfully",
      { pagination },
    );
  });
};

export default getReportProjectSummaryController;
