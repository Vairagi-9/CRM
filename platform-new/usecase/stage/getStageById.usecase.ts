const getStageByIdUsecase = ({ stageModel, NotFoundError, logger }: any) => {
  return async (id: string) => {
    const stage = await stageModel.findById(id);

    if (!stage) {
      logger.warn("Stage not found", { stageId: id });
      throw new NotFoundError("Stage");
    }

    logger.info("Stage fetched successfully", { stageId: id });
    return stage;
  };
};

export default getStageByIdUsecase;
