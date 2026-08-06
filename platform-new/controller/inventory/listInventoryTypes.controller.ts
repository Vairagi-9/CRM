const listInventoryTypesController = ({ listInventoryTypesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /inventory/types - list', { requestId: res.locals.requestId });
    const result = await listInventoryTypesUsecase(req.query);
    return ApiResponseHandler.success(res, result.items, 'Inventory types fetched successfully', {
      pagination: result.pagination,
    });
  });
};

export default listInventoryTypesController;
