const listInventoryController = ({ listInventoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /inventory - list', { requestId: res.locals.requestId });
    const { items, pagination } = await listInventoryUsecase(req.query);
    return ApiResponseHandler.success(
      res,
      items,
      'Inventory fetched successfully',
      { pagination }
    );
  });
};

export default listInventoryController;
