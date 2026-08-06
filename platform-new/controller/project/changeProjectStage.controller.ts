const changeProjectStageController = ({
  changeProjectStageUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("PATCH /projects/:id/stage - change project stage request", {
      projectId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const project = await changeProjectStageUsecase(
      id,
      req.body,
      user.id,
      user.permissions,
    );

    logger.info("PATCH /projects/:id/stage - project stage changed", {
      projectId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      project,
      "Project stage changed successfully",
    );
  });
};

export default changeProjectStageController;
