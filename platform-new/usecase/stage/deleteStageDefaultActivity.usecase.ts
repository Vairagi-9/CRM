const deleteStageDefaultActivityUsecase = ({
  stageModel,
  NotFoundError,
  logger,
}: any) => {
  return async (stageId: string, templateId: string, userId: string) => {
    const defaultActivities = await stageModel.deleteDefaultActivity(stageId, templateId);
    if (!defaultActivities) {
      logger.warn("Stage default activity not found for deletion", { stageId, templateId, userId });
      throw new NotFoundError("Stage default activity");
    }

    logger.info("Stage default activity deleted", { stageId, templateId, userId });
    return defaultActivities;
  };
};

export default deleteStageDefaultActivityUsecase;
