const createCompanyCrudControllerFactory = ({
  createCompanyUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("POST /companies - create company request", {
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const company = await createCompanyUsecase(req.body, user.id);

    logger.info("POST /companies - company created", {
      userId: user.id,
      companyId: company?.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.created(
      res,
      company,
      "Company created successfully",
    );
  });
};

export default createCompanyCrudControllerFactory;
