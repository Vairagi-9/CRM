const getReportProjectExportUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string, filters: any) => {
    const projectSummary = await reportModel.getProjectSummary(id, {
      ...filters,
      paginate: false,
    });

    if (!projectSummary) {
      throw new NotFoundError("Report target");
    }

    return {
      target: projectSummary.target,
      projects: projectSummary.rows,
    };
  };
};

export default getReportProjectExportUsecase;
