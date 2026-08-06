const updateStageUsecase = ({
  stageModel,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, data: any, userId: string) => {
    const existingStage = await stageModel.findById(id);
    if (!existingStage) {
      logger.warn("Stage not found for update", { stageId: id, userId });
      throw new NotFoundError("Stage");
    }

    if (data.name) {
      const duplicateStage = await stageModel.findByName(data.name);
      if (duplicateStage && duplicateStage.id !== id) {
        throw new ValidationError("A stage with this name already exists.");
      }
    }

    const hasAnyUpdate =
      data.name !== undefined || data.order_number !== undefined;
    if (!hasAnyUpdate) {
      throw new ValidationError("Provide at least one stage field to update.");
    }

    let updatedStage;
    try {
      updatedStage = await stageModel.update(id, data);
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ValidationError("A stage with this name already exists.");
      }

      throw error;
    }

    if (!updatedStage) {
      logger.warn("Stage not found after update", { stageId: id, userId });
      throw new NotFoundError("Stage");
    }

    logger.info("Stage updated successfully", { stageId: id, userId });
    return updatedStage;
  };
};

export default updateStageUsecase;
