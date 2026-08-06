const createOrderController = ({ createOrderUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const projectIdFromParams = req.params?.projectId;
    const payload = {
      ...req.body,
      project_id: projectIdFromParams ?? req.body.project_id,
    };
 
    logger.info("POST /orders - create order request", {
      userId: user.id,
      role: user.role,
      projectId: payload.project_id,
      requestId: res.locals.requestId,
    });
 
    const order = await createOrderUsecase(payload, user.id, user.permissions);
 
    logger.info("POST /orders - order created", { orderId: order?.id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.created(res, order, "Order created successfully");
  });
};
 
export default createOrderController;
 
