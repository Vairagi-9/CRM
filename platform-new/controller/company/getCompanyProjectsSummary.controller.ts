const getCompanyProjectsSummaryControllerFactory = ({
  getCompanyProjectsSummaryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("GET /companies/:id/project-summary - request", {
      companyId: id,
      userId: user?.id,
      requestId: res.locals.requestId,
    });

    const summary = await getCompanyProjectsSummaryUsecase(id);

    logger.info("GET /companies/:id/project-summary - success", {
      companyId: id,
      userId: user?.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      summary,
      "Company project summary retrieved successfully",
    );
  });
};

export default getCompanyProjectsSummaryControllerFactory;
