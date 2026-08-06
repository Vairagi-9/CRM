const createStageDefaultActivityUsecase = ({
  stageModel,
  NotFoundError,
  logger,
}: any) => {
  return async (stageId: string, data: any, userId: string) => {
    const defaultActivities = await stageModel.createDefaultActivity(stageId, data);
    if (!defaultActivities) {
      logger.warn("Stage not found for default activity creation", { stageId, userId });
      throw new NotFoundError("Stage");
    }

    logger.info("Stage default activity created", { stageId, userId });
    return defaultActivities;
  };
};

export default createStageDefaultActivityUsecase;
