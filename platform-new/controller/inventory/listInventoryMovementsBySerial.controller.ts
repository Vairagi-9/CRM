const listInventoryMovementsBySerialController = ({ listInventoryMovementsBySerialUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { serial_number } = req.params;
    logger.info('GET /inventory/serials/:serial_number/history - list', { serial_number, requestId: res.locals.requestId });
    const result = await listInventoryMovementsBySerialUsecase(serial_number, req.query);
    return ApiResponseHandler.success(res, result.items, 'Inventory serial history fetched successfully', {
      pagination: result.pagination,
    });
  });
};

export default listInventoryMovementsBySerialController;
