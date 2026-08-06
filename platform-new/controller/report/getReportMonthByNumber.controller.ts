const getReportMonthByNumberController = ({
  getReportMonthByNumberUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const month = await getReportMonthByNumberUsecase(
      req.params.id,
      Number(req.params.monthNumber),
    );

    return ApiResponseHandler.success(
      res,
      month,
      "Report month fetched successfully",
    );
  });
};

export default getReportMonthByNumberController;
