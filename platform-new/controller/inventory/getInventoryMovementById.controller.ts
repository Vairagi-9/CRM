const getInventoryMovementByIdController = ({ getInventoryMovementByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /inventory/movements/:id - get', { id, requestId: res.locals.requestId });
    const item = await getInventoryMovementByIdUsecase(id);
    return ApiResponseHandler.success(res, item, 'Inventory movement fetched successfully');
  });
};

export default getInventoryMovementByIdController;
