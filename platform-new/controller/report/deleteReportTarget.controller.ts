const deleteReportTargetController = ({
  deleteReportTargetUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const result = await deleteReportTargetUsecase(req.params.id, req.currentUser);

    return ApiResponseHandler.success(
      res,
      result,
      "Report target deleted successfully",
    );
  });
};

export default deleteReportTargetController;
