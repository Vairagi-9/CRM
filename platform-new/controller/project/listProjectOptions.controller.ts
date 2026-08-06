const listProjectOptionsController = ({
  listProjectOptionsUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams({
      ...req.query,
      limit: req.query.limit ?? 10,
      sortBy: req.query.sortBy ?? "name",
      sortOrder: req.query.sortOrder ?? "asc",
    });

    logger.info("GET /projects/options - project options request", {
      userId: user.id,
      query: req.query,
      requestId: res.locals.requestId,
    });

    const filters = {
      project_name_search: req.query.search,
      company_id: req.query.company_id,
      page: paginationParams.page,
      limit: Math.min(paginationParams.limit, 10),
      sortBy: paginationParams.sortBy,
      sortOrder: paginationParams.sortOrder,
    };

    const { projects, pagination } = await listProjectOptionsUsecase(
      filters,
      user.id,
      user.permissions,
    );

    return ApiResponseHandler.success(
      res,
      projects,
      "Project options fetched successfully",
      { pagination },
    );
  });
};

export default listProjectOptionsController;
