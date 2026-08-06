const getProjectsByStageUsecase = ({
  listProjectsUsecase,
  stageModel,
  NotFoundError,
  logger,
}: any) => {
  return async (
    stageId: string,
    filters: any,
    userId: string,
    userPermissions: string[],
  ) => {
    logger.info("Fetching projects by stage", { stageId, userId });

    const stage = await stageModel.findById(stageId);
    if (!stage) {
      throw new NotFoundError("Stage");
    }

    return listProjectsUsecase(
      {
        ...filters,
        stage_id: stageId,
      },
      userId,
      userPermissions,
    );
  };
};

export default getProjectsByStageUsecase;
