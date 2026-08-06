const getReportQuartersController = ({
  getReportQuartersUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const quarters = await getReportQuartersUsecase(req.params.id);

    return ApiResponseHandler.success(
      res,
      quarters,
      "Report quarter summaries fetched successfully",
    );
  });
};

export default getReportQuartersController;
