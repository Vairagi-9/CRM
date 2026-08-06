const listInventoryMovementsByInventoryController = ({ listInventoryMovementsByInventoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /inventory/:id/movements - list', { id, requestId: res.locals.requestId });
    const result = await listInventoryMovementsByInventoryUsecase(id, req.query);
    return ApiResponseHandler.success(res, result.items, 'Inventory movements fetched successfully', {
      pagination: result.pagination,
    });
  });
};

export default listInventoryMovementsByInventoryController;
