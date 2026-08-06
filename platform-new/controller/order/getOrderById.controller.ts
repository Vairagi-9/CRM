const getOrderByIdController = ({ getOrderByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const user = req.currentUser;

    logger.info("GET /orders/:id - get order request", { orderId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const order = await getOrderByIdUsecase(id, user.id, user.permissions);

    logger.info("GET /orders/:id - order returned", { orderId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, order, "Order fetched successfully");
  });
};

export default getOrderByIdController;

