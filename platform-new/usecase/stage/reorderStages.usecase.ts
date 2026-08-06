const reorderStagesUsecase = ({
  stageModel,
  ValidationError,
  logger,
}: any) => {
  return async (stageIds: string[], userId: string) => {
    const existingStages = await stageModel.findAll();

    if (!stageIds.length) {
      throw new ValidationError("Provide at least one stage to reorder.");
    }

    if (existingStages.length !== stageIds.length) {
      throw new ValidationError(
        "The reorder request must include every active stage exactly once.",
      );
    }

    const existingStageIds = new Set<string>(
      existingStages.map((stage: any) => stage.id as string),
    );
    const requestedStageIds = new Set<string>(stageIds);

    if (requestedStageIds.size !== stageIds.length) {
      throw new ValidationError("The reorder request cannot contain duplicate stage IDs.");
    }

    const hasAllStages =
      [...existingStageIds].every((stageId) => requestedStageIds.has(stageId)) &&
      [...requestedStageIds].every((stageId) => existingStageIds.has(stageId));

    if (!hasAllStages) {
      throw new ValidationError(
        "The reorder request must include every active stage exactly once.",
      );
    }

    const reorderedStages = await stageModel.reorder(stageIds);

    logger.info("Stages reordered successfully", {
      userId,
      count: reorderedStages.length,
    });

    return reorderedStages;
  };
};

export default reorderStagesUsecase;
