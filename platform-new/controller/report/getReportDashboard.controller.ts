const getReportDashboardController = ({
  getReportDashboardUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const dashboard = await getReportDashboardUsecase(req.params.id);

    return ApiResponseHandler.success(
      res,
      dashboard,
      "Report dashboard fetched successfully",
    );
  });
};

export default getReportDashboardController;
