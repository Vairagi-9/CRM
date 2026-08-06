const deleteStageUsecase = ({
  stageModel,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, userId: string) => {
    const existingStage = await stageModel.findById(id);
    if (!existingStage) {
      logger.warn("Stage not found for delete", { stageId: id, userId });
      throw new NotFoundError("Stage");
    }

    const activeProjectCount = await stageModel.countActiveProjectReferences(id);
    if (activeProjectCount > 0) {
      throw new ValidationError(
        "This stage cannot be deleted because active projects are still using it.",
      );
    }

    const deleted = await stageModel.softDelete(id);
    if (!deleted) {
      logger.warn("Stage not found after delete", { stageId: id, userId });
      throw new NotFoundError("Stage");
    }

    logger.info("Stage deleted successfully", { stageId: id, userId });
    return true;
  };
};

export default deleteStageUsecase;
