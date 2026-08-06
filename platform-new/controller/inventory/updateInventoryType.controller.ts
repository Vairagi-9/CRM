const updateInventoryTypeController = ({ updateInventoryTypeUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    logger.info('PUT /inventory/types/:id - update', { id, requestId: res.locals.requestId });
    const item = await updateInventoryTypeUsecase(id, req.body, user?.id);
    return ApiResponseHandler.success(res, item, 'Inventory type updated successfully');
  });
};

export default updateInventoryTypeController;
