const deleteSalesTargetController = ({
  deleteSalesTargetUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const result = await deleteSalesTargetUsecase(req.params.id, req.currentUser);

    return ApiResponseHandler.success(
      res,
      result,
      "Sales target deleted successfully",
    );
  });
};

export default deleteSalesTargetController;
