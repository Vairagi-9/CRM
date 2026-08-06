const createInventoryTypeController = ({ createInventoryTypeUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info('POST /inventory/types - create request', { requestId: res.locals.requestId });
    const item = await createInventoryTypeUsecase(req.body, user?.id);
    return ApiResponseHandler.created(res, item, 'Inventory type created successfully');
  });
};

export default createInventoryTypeController;
