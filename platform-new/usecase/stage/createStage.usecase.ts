const createStageUsecase = ({ stageModel, ValidationError, logger }: any) => {
  return async (data: any, userId: string) => {
    const existingStage = await stageModel.findByName(data.name);
    if (existingStage) {
      throw new ValidationError("A stage with this name already exists.");
    }

    let stage;
    try {
      stage = await stageModel.create(data);
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ValidationError("A stage with this name already exists.");
      }

      throw error;
    }

    logger.info("Stage created successfully", {
      userId,
      stageId: stage?.id,
    });

    return stage;
  };
};

export default createStageUsecase;
