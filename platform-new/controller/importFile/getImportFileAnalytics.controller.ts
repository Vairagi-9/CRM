const getImportFileAnalyticsController = ({
  getImportFileAnalyticsUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("GET /import-files/:id/analytics - request", {
      userId: req.currentUser?.id,
      importFileId: req.params.id,
      requestId: res.locals.requestId,
    });

    const result = await getImportFileAnalyticsUsecase(
      req.params.id,
      req.currentUser,
    );

    return ApiResponseHandler.success(res, result, "Import file analytics retrieved successfully");
  });
};

export default getImportFileAnalyticsController;
