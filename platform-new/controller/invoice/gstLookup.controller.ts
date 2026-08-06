const gstLookupController = ({
  gstLookupUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info("POST /invoices/gstin-lookup - GST lookup request", {
      requestId: res.locals.requestId,
      userId: req.currentUser.id,
    });

    const result = await gstLookupUsecase(req.body.gstin);

    return ApiResponseHandler.success(
      res,
      result,
      "GST details fetched successfully",
    );
  });
};

export default gstLookupController;
