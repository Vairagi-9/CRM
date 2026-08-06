const getReportMonthByNumberUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string, monthNumber: number) => {
    const months = await reportModel.getMonthSummaries(id);
    if (!months) {
      throw new NotFoundError("Report target");
    }

    const month = months.find((entry: any) => Number(entry.month_number) === Number(monthNumber));
    if (!month) {
      throw new NotFoundError("Report month");
    }

    return month;
  };
};

export default getReportMonthByNumberUsecase;
