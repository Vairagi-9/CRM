const createSalesTargetController = ({
  createSalesTargetUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const target = await createSalesTargetUsecase(req.body, req.currentUser);
    const isBulk = Array.isArray(target);

    return ApiResponseHandler.created(
      res,
      target,
      isBulk
        ? "Sales targets created successfully"
        : "Sales target created successfully",
    );
  });
};

export default createSalesTargetController;
