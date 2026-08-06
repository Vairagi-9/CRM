const getReportMonthsUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string) => {
    const months = await reportModel.getMonthSummaries(id);
    if (!months) {
      throw new NotFoundError("Report target");
    }

    return months;
  };
};

export default getReportMonthsUsecase;
