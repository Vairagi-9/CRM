const updateInventoryController = ({ updateInventoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    logger.info('PATCH /inventory/:id - update', { id, requestId: res.locals.requestId });
    const item = await updateInventoryUsecase(id, req.body, user?.id);
    return ApiResponseHandler.success(res, item, 'Inventory item updated successfully');
  });
};

export default updateInventoryController;
