const listContactAssigneesController = ({ listContactAssigneesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info("GET /contacts/assignees - list contact assignees request", {
      userId: currentUser.id,
      requestId: res.locals.requestId,
    });

    const assignees = await listContactAssigneesUsecase(currentUser);

    logger.info("GET /contacts/assignees - list contact assignees returned", {
      userId: currentUser.id,
      count: assignees.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, assignees, "Contact assignees fetched successfully");
  });
};

export default listContactAssigneesController;
