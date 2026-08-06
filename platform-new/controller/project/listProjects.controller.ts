const listProjectsController = ({ listProjectsUsecase, listProjectOptionsUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);
    const isOptionsRequest = String(req.query.options ?? "").toLowerCase() === "true";

    logger.info('GET /projects - list projects request', { userId: user.id, role: user.role, query: req.query, requestId: res.locals.requestId });

    if (isOptionsRequest) {
      const { projects, pagination } = await listProjectOptionsUsecase(
        {
          project_name_search: req.query.search,
          page: paginationParams.page,
          limit: Math.min(paginationParams.limit, 10),
          sortBy: "name",
          sortOrder: "asc",
        },
        user.id,
        user.permissions,
      );

      logger.info('GET /projects?options=true - project options returned', { userId: user.id, count: projects.length, requestId: res.locals.requestId });
      return ApiResponseHandler.success(res, projects, 'Project options fetched successfully', { pagination });
    }

    const filters: any = {
      stage_id: req.query.stage_id,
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
      sortBy: paginationParams.sortBy === 'createdAt'
        ? 'created_at'
        : paginationParams.sortBy === 'updatedAt'
          ? 'updated_at'
          : paginationParams.sortBy,
    };

    const { projects, pagination } = await listProjectsUsecase(filters, user.id, user.permissions);

    logger.info('GET /projects - projects returned', { userId: user.id, count: projects.length, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, projects, 'Projects fetched successfully', { pagination });
  });
};

export default listProjectsController;
