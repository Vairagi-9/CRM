const listProjectSubtypesUsecase = ({ projectTypeModel, NotFoundError, logger }: any) => {
  return async (id: string) => {
    const projectType = await projectTypeModel.findById(id);
    if (!projectType) {
      throw new NotFoundError("Project type");
    }

    logger.info("Listing project subtypes", { projectTypeId: id });
    return projectTypeModel.listSubtypes(id);
  };
};

export default listProjectSubtypesUsecase;
