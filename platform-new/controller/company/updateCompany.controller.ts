const updateCompanyCrudControllerFactory = ({
  updateCompanyUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info("PATCH /companies/:id - update company request", {
      userId: user.id,
      companyId: id,
      requestId: res.locals.requestId,
    });

    const result = await updateCompanyUsecase(id, req.body, user.id);

    logger.info("PATCH /companies/:id - company updated", {
      userId: user.id,
      companyId: id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      result.data,
      result.message,
    );
  });
};

export default updateCompanyCrudControllerFactory;
