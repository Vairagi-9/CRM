const getCompanyByIdController = ({
  getCompanyByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("GET /companies/:id - get company request", {
      companyId: req.params.id,
      requestId: res.locals.requestId,
    });

    const company = await getCompanyByIdUsecase(req.params.id, req.currentUser);

    logger.info("GET /companies/:id - company returned", {
      companyId: req.params.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      company,
      "Company fetched successfully",
    );
  });
};

export default getCompanyByIdController;
