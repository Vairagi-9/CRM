const listProjectOptionsUsecase = ({
  projectModel,
  getPaginationMeta,
  logger,
}: any) => {
  return async (filters: any, userId: string) => {
    const { projects, total } = await projectModel.findAll({
      ...filters,
      limit: Math.min(Number(filters.limit) || 10, 10),
      sortBy: filters.sortBy ?? "name",
      sortOrder: filters.sortOrder ?? "asc",
    });

    const projectOptions = projects.map((project: any) => ({
      id: project.id,
      name: project.name,
      company_id: project.company_id,
      company_name: project.company_name,
    }));

    const pagination = getPaginationMeta(total, {
      page: filters.page ?? 1,
      limit: Math.min(Number(filters.limit) || 10, 10),
      sortBy: filters.sortBy ?? "name",
      sortOrder: filters.sortOrder ?? "asc",
    });

    logger.info("Project options fetched", {
      userId,
      count: projectOptions.length,
      page: pagination.page,
    });

    return { projects: projectOptions, pagination };
  };
};

export default listProjectOptionsUsecase;
