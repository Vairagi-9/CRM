const createInventoryController = ({ createInventoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info('POST /inventory - create request', { requestId: res.locals.requestId });
    const item = await createInventoryUsecase(req.body, user?.id);
    return ApiResponseHandler.created(res, item, 'Inventory item created successfully');
  });
};

export default createInventoryController;
