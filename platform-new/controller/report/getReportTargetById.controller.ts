const getReportTargetByIdController = ({
  getReportTargetByIdUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const target = await getReportTargetByIdUsecase(req.params.id);

    return ApiResponseHandler.success(
      res,
      target,
      "Report target fetched successfully",
    );
  });
};

export default getReportTargetByIdController;
