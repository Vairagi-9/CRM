const listStagesUsecase = ({ stageModel, logger }: any) => {
  return async () => {
    const stages = await stageModel.findAll();

    logger.info("Stages fetched successfully", {
      count: stages.length,
    });

    return stages;
  };
};

export default listStagesUsecase;
