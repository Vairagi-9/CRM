const getSalesTargetAchievementController = ({
  getSalesTargetAchievementUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const achievement = await getSalesTargetAchievementUsecase(req.params.id, req.currentUser);

    return ApiResponseHandler.success(
      res,
      achievement,
      "Sales target achievement fetched successfully",
    );
  });
};

export default getSalesTargetAchievementController;
