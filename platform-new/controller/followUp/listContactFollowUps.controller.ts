const listContactFollowUpsController = ({
  listContactFollowUpsUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const paginationParams = getPaginationParams(req.query);
    const requestedContactType = req.query.contact_type ?? req.query.flag ?? null;

    logger.info("GET /contacts/:id/follow-ups - list request", {
      contactId: req.params.id,
      requestedContactType,
      requestId: res.locals.requestId,
    });

    const result = await listContactFollowUpsUsecase(
      {
        contact_id: req.params.id,
        contact_type: requestedContactType ?? undefined,
        page: paginationParams.page,
        limit: paginationParams.limit,
      },
      currentUser,
    );

    logger.info("GET /contacts/:id/follow-ups - list returned", {
      contactId: req.params.id,
      contactType: result.followUps[0]?.contact_type ?? requestedContactType,
      count: result.followUps.length,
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

export default listContactFollowUpsController;
