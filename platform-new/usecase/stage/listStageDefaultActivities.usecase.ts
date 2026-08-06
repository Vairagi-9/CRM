const listStageDefaultActivitiesUsecase = ({
  stageModel,
  NotFoundError,
  logger,
}: any) => {
  return async (stageId: string, userId: string) => {
    const defaultActivities = await stageModel.listDefaultActivities(stageId);
    if (!defaultActivities) {
      logger.warn("Stage not found for default activity listing", { stageId, userId });
      throw new NotFoundError("Stage");
    }

    return defaultActivities;
  };
};

export default listStageDefaultActivitiesUsecase;
