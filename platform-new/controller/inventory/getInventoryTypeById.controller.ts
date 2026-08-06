const getInventoryTypeByIdController = ({ getInventoryTypeByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /inventory/types/:id - get', { id, requestId: res.locals.requestId });
    const item = await getInventoryTypeByIdUsecase(id);
    return ApiResponseHandler.success(res, item, 'Inventory type fetched successfully');
  });
};

export default getInventoryTypeByIdController;
