const getFollowUpByIdController = ({
  getFollowUpByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info("GET /follow-ups/:id - request", {
      followUpId: req.params.id,
      requestId: res.locals.requestId,
    });

    const followUp = await getFollowUpByIdUsecase(req.params.id, currentUser);

    logger.info("GET /follow-ups/:id - returned", {
      followUpId: req.params.id,
      contactType: followUp.contact_type,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      followUp,
      "Follow up fetched successfully",
    );
  });
};

export default getFollowUpByIdController;
