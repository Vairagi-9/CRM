const getReportProjectDetailsController = ({
  getReportProjectDetailsUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const details = await getReportProjectDetailsUsecase(
      req.params.id,
      req.params.projectId,
    );

    return ApiResponseHandler.success(
      res,
      details,
      "Report project details fetched successfully",
    );
  });
};

export default getReportProjectDetailsController;
