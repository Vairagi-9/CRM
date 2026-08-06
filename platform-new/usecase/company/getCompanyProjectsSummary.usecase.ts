const getCompanyProjectsSummaryUsecaseFactory = ({
  companyCrudModel,
  NotFoundError,
  logger,
}: any) => {
  return async (id: string) => {
    const company = await companyCrudModel.findById(id);

    if (!company) {
      throw new NotFoundError("Company");
    }

    const summary = await companyCrudModel.getProjectSummary(id);

    logger.info("Company project summary retrieved", {
      companyId: id,
      totalProjects: summary.total_projects,
    });

    return {
      company_id: company.id,
      company_name: company.name,
      total_projects: summary.total_projects,
      completed_projects: summary.completed_projects,
      running_projects: summary.running_projects,
    };
  };
};

export default getCompanyProjectsSummaryUsecaseFactory;
