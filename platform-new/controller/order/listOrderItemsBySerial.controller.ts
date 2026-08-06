const listOrderItemsBySerialController = ({ listOrderItemsBySerialUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { serial_number } = req.params;
    logger.info("GET /orders/serials/:serial_number - list", { serial_number, requestId: res.locals.requestId });
    const result = await listOrderItemsBySerialUsecase(serial_number, req.query, user?.id, user?.permissions ?? []);
    return ApiResponseHandler.success(res, result.items, "Order serial history fetched successfully", {
      pagination: result.pagination,
    });
  });
};

export default listOrderItemsBySerialController;
