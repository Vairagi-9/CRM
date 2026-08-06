const getProjectsByStageController = ({
  getProjectsByStageUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { stageId } = req.params;
    const paginationParams = getPaginationParams(req.query);

    logger.info(
      "GET /projects/stage/:stageId - list projects by stage request",
      {
        stageId,
        userId: user.id,
        role: user.role,
        query: req.query,
        requestId: res.locals.requestId,
      },
    );

    const filters: any = {
      priority: req.query.priority,
      assigned_to: req.query.assigned_to,
      company_id: req.query.company_id,
      state: req.query.state,
      city: req.query.city,
      ac_capacity: req.query.ac_capacity,
      dc_capacity: req.query.dc_capacity,
      epc: req.query.epc,
      created_by: req.query.created_by,
      updated_by: req.query.updated_by,
      search: req.query.search,
      created_period: req.query.created_period,
      created_at_from: req.query.created_at_from,
      created_at_to: req.query.created_at_to,
      updated_at_from: req.query.updated_at_from,
      updated_at_to: req.query.updated_at_to,
      ...paginationParams,
      sortBy:
        paginationParams.sortBy === "createdAt"
          ? "created_at"
          : paginationParams.sortBy === "updatedAt"
            ? "updated_at"
            : paginationParams.sortBy,
    };

    const { projects, pagination } = await getProjectsByStageUsecase(
      stageId,
      filters,
      user.id,
      user.permissions,
    );

    logger.info("GET /projects/stage/:stageId - projects returned", {
      stageId,
      userId: user.id,
      count: projects.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      projects,
      "Projects fetched successfully",
      { pagination },
    );
  });
};

export default getProjectsByStageController;
