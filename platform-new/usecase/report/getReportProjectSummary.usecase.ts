const getReportProjectSummaryUsecase = ({
  reportModel,
  getPaginationMeta,
  NotFoundError,
}: any) => {
  return async (id: string, filters: any) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const sortBy = filters.sortBy ?? "project_name";
    const sortOrder = filters.sortOrder ?? "asc";

    const result = await reportModel.getProjectSummary(id, {
      ...filters,
      page,
      limit,
      sortBy,
      sortOrder,
    });

    if (!result) {
      throw new NotFoundError("Report target");
    }

    return {
      target: result.target,
      projects: result.rows,
      pagination: getPaginationMeta(result.total, {
        page,
        limit,
        sortBy,
        sortOrder,
      }),
    };
  };
};

export default getReportProjectSummaryUsecase;
