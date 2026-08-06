const getImportFileStateAnalyticsController = ({
  getImportFileStateAnalyticsUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("GET /import-files/analytics/state - request", {
      userId: req.currentUser?.id,
      requestId: res.locals.requestId,
    });

    const result = await getImportFileStateAnalyticsUsecase(
      {
        state: req.query?.state,
        created_by: req.query?.created_by,
        from: req.query?.from,
        to: req.query?.to,
      },
      req.currentUser,
    );

    return ApiResponseHandler.success(res, result, "Import file state analytics fetched successfully");
  });
};

export default getImportFileStateAnalyticsController;
