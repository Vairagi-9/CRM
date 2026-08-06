const updateStageDefaultActivityUsecase = ({
  stageModel,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (stageId: string, templateId: string, data: any, userId: string) => {
    const hasAnyUpdate =
      data.name !== undefined ||
      data.description !== undefined ||
      data.priority !== undefined ||
      data.expected_time !== undefined;

    if (!hasAnyUpdate) {
      throw new ValidationError("Provide at least one template field to update.");
    }

    const defaultActivities = await stageModel.updateDefaultActivity(stageId, templateId, data);
    if (!defaultActivities) {
      logger.warn("Stage default activity not found for update", { stageId, templateId, userId });
      throw new NotFoundError("Stage default activity");
    }

    logger.info("Stage default activity updated", { stageId, templateId, userId });
    return defaultActivities;
  };
};

export default updateStageDefaultActivityUsecase;
