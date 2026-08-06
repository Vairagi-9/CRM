const updateProjectStagePlansController = ({
  updateProjectStagePlansUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info(
      "PATCH /projects/:id/stage-plans - update project stage plans request",
      {
        projectId: id,
        userId: user.id,
        role: user.role,
        requestId: res.locals.requestId,
      },
    );

    const project = await updateProjectStagePlansUsecase(
      id,
      req.body,
      user.id,
      user.permissions,
    );

    logger.info(
      "PATCH /projects/:id/stage-plans - project stage plans updated",
      {
        projectId: id,
        userId: user.id,
        requestId: res.locals.requestId,
      },
    );

    return ApiResponseHandler.success(
      res,
      project,
      "Project stage plans updated successfully",
    );
  });
};

export default updateProjectStagePlansController;
