const listProjectHistoryByInventoryController = ({
  listProjectHistoryByInventoryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /inventory/:id/history - list', { inventoryId: id, requestId: res.locals.requestId });
    const { items, pagination } = await listProjectHistoryByInventoryUsecase(id, req.query);
    return ApiResponseHandler.success(
      res,
      items,
      'Inventory history fetched successfully',
      { pagination }
    );
  });
};

export default listProjectHistoryByInventoryController;
