const getReportDashboardUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string) => {
    const dashboard = await reportModel.getDashboardSummary(id);
    if (!dashboard) {
      throw new NotFoundError("Report target");
    }

    return dashboard;
  };
};

export default getReportDashboardUsecase;
