const getReportTargetByIdUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string) => {
    const target = await reportModel.getTargetTree(id);
    if (!target) {
      throw new NotFoundError("Report target");
    }

    return target;
  };
};

export default getReportTargetByIdUsecase;
