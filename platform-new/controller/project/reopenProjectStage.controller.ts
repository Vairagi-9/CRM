const reopenProjectStageController = ({
  reopenProjectStageUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { stageId, reason } = req.body;

    logger.info("POST /projects/:id/reopen-stage - reopen project stage request", {
      projectId: id,
      stageId,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const project = await reopenProjectStageUsecase(
      id,
      { stageId, reason },
      user.id,
      user.permissions,
    );

    logger.info("POST /projects/:id/reopen-stage - project stage reopened", {
      projectId: id,
      stageId,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      project,
      "Project stage reopened successfully",
    );
  });
};

export default reopenProjectStageController;
