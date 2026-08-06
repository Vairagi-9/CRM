const getReportMonthsController = ({
  getReportMonthsUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const months = await getReportMonthsUsecase(req.params.id);

    return ApiResponseHandler.success(
      res,
      months,
      "Report month summaries fetched successfully",
    );
  });
};

export default getReportMonthsController;
