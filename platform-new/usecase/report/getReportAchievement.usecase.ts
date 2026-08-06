const getReportAchievementUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string) => {
    const achievement = await reportModel.getAchievement(id);
    if (!achievement) {
      throw new NotFoundError("Report target");
    }

    return achievement;
  };
};

export default getReportAchievementUsecase;
