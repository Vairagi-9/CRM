const getReportExportUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string, filters: any) => {
    const achievement = await reportModel.getAchievement(id);
    if (!achievement) {
      throw new NotFoundError("Report target");
    }

    const projectSummary = await reportModel.getProjectSummary(id, {
      ...filters,
      paginate: false,
    });

    if (!projectSummary) {
      throw new NotFoundError("Report target");
    }

    return {
      target: projectSummary.target,
      achievement,
      projects: projectSummary.rows,
    };
  };
};

export default getReportExportUsecase;
