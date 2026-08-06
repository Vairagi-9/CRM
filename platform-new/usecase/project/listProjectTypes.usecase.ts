const listProjectTypesUsecase = ({ projectTypeModel, logger }: any) => {
  return async () => {
    logger.info("Listing project types");
    return projectTypeModel.listRootTypes();
  };
};

export default listProjectTypesUsecase;
