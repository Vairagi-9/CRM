const getReportQuartersUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string) => {
    const quarters = await reportModel.getQuarterSummaries(id);
    if (!quarters) {
      throw new NotFoundError("Report target");
    }

    return quarters;
  };
};

export default getReportQuartersUsecase;
