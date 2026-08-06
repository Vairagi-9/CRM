const getCompanySummaryController = ({
  getCompanySummaryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (_req: any, res: any) => {
    logger.info("GET /companies/summary - summary request", {
      requestId: res.locals.requestId,
    });

    const summary = await getCompanySummaryUsecase();

    logger.info("GET /companies/summary - summary returned", {
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      summary,
      "Company summary fetched successfully",
    );
  });
};

export default getCompanySummaryController;
