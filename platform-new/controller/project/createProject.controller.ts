const createProjectController = ({
  createProjectUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("POST /projects - create project request", {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    if (req.body.stage_ids !== undefined && req.body.stage_ids !== null) {
      if (typeof req.body.stage_ids === "string") {
        const trimmed = req.body.stage_ids.trim();
        req.body.stage_ids = trimmed ? [trimmed] : [];
      } else if (!Array.isArray(req.body.stage_ids)) {
        req.body.stage_ids = [];
      }
    }

    const project = await createProjectUsecase(req.body, user.id);

    logger.info("POST /projects - project created", {
      projectId: project?.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.created(
      res,
      project,
      "Project created successfully",
    );
  });
};

export default createProjectController;
