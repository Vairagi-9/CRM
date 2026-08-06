const getInventoryByIdController = ({ getInventoryByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('GET /inventory/:id - get', { id, requestId: res.locals.requestId });
    const item = await getInventoryByIdUsecase(id);
    return ApiResponseHandler.success(res, item, 'Inventory item fetched successfully');
  });
};

export default getInventoryByIdController;
