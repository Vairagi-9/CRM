const deleteInventoryTypeController = ({ deleteInventoryTypeUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    logger.info('DELETE /inventory/types/:id - delete', { id, requestId: res.locals.requestId });
    const result = await deleteInventoryTypeUsecase(id);
    return ApiResponseHandler.success(res, result, 'Inventory type deleted successfully');
  });
};

export default deleteInventoryTypeController;
