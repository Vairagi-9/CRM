const listProjectOrdersController = ({
  listProjectOrdersUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const orders = await listProjectOrdersUsecase(
      req.query.project_id,
      req.currentUser.id,
      req.currentUser.permissions,
      req.currentUser.role,
    );

    return ApiResponseHandler.success(
      res,
      orders,
      "Project orders fetched successfully",
    );
  });
};

export default listProjectOrdersController;
