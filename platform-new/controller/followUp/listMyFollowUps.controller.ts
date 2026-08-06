const listMyFollowUpsController = ({
  listMyFollowUpsUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    logger.info("GET /follow-ups/my - list request", {
      userId: currentUser.id,
      search: req.query.search,
      createdBy: req.query.created_by,
      requestId: res.locals.requestId,
    });

    const result = await listMyFollowUpsUsecase(
      {
        search: req.query.search ?? undefined,
        created_by: req.query.created_by ?? undefined,
        status: req.query.status ?? undefined,
        contact_type: req.query.contact_type ?? undefined,
        follow_up_type: req.query.follow_up_type ?? undefined,
        follow_up_date: req.query.follow_up_date ?? undefined,
        next_follow_up_date: req.query.next_follow_up_date ?? undefined,
        closing_date: req.query.closing_date ?? undefined,
        created_at: req.query.created_at ?? undefined,
        updated_at: req.query.updated_at ?? undefined,
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      currentUser,
    );

    logger.info("GET /follow-ups/my - list returned", {
      userId: currentUser.id,
      followUpCount: result.followUps.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      result.followUps,
      "Follow ups fetched successfully",
      { pagination: result.pagination },
    );
  });
};

export default listMyFollowUpsController;
