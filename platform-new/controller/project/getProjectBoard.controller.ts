const getProjectBoardController = ({
  getProjectBoardUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    logger.info("GET /projects/board - project board request", {
      userId: user.id,
      role: user.role,
      query: req.query,
      requestId: res.locals.requestId,
    });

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
    };

    const { board, pagination } = await getProjectBoardUsecase(
      filters,
      user.id,
      user.permissions,
    );

    logger.info("GET /projects/board - project board returned", {
      userId: user.id,
      stages: board.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      board,
      "Project board fetched successfully",
      { pagination },
    );
  });
};

export default getProjectBoardController;
