const getReportAchievementController = ({
  getReportAchievementUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const achievement = await getReportAchievementUsecase(req.params.id);

    return ApiResponseHandler.success(
      res,
      achievement,
      "Report achievement fetched successfully",
    );
  });
};

export default getReportAchievementController;
