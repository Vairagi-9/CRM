const addInventoryMovementController = ({ addInventoryMovementUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    logger.info('POST /inventory/movements - add', { requestId: res.locals.requestId });
    const item = await addInventoryMovementUsecase(req.body, user?.id);
    return ApiResponseHandler.created(res, item, 'Inventory movement created successfully');
  });
};

export default addInventoryMovementController;
