const listInventoryMovementsController = ({ listInventoryMovementsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('GET /inventory/movements - list', { requestId: res.locals.requestId });
    const result = await listInventoryMovementsUsecase(req.query);
    return ApiResponseHandler.success(res, result.items, 'Inventory movements fetched successfully', {
      pagination: result.pagination,
    });
  });
};

export default listInventoryMovementsController;
