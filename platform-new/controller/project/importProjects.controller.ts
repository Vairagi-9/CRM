const importProjectsController = ({
  importProjectsUsecase,
  ApiResponseHandler,
  asyncHandler,
  ValidationError,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const file = req.file;

    logger.info("POST /projects/import - request", {
      userId: user.id,
      requestId: res.locals.requestId,
    });

    if (!file?.buffer?.length) {
      throw new ValidationError("Import file is required");
    }

    const result = await importProjectsUsecase(file.buffer, user.id);

    logger.info("POST /projects/import - completed", {
      userId: user.id,
      imported: result.imported_count,
      failed: result.failed_count,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result, "Projects imported successfully");
  });
};

export default importProjectsController;
