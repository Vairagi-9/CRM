const getReportProjectDetailsUsecase = ({
  reportModel,
  NotFoundError,
}: any) => {
  return async (id: string, projectId: string) => {
    const projectDetails = await reportModel.getProjectDetails(id, projectId);
    if (!projectDetails) {
      throw new NotFoundError("Report project");
    }

    return projectDetails;
  };
};

export default getReportProjectDetailsUsecase;
