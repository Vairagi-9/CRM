const listReportTargetsUsecase = ({
  reportModel,
  getPaginationMeta,
  logger,
}: any) => {
  return async (filters: any) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const sortBy = filters.sortBy ?? "created_at";
    const sortOrder = filters.sortOrder ?? "desc";

    const { targets, total } = await reportModel.findAllTargets({
      ...filters,
      page,
      limit,
      sortBy,
      sortOrder,
    });

    logger.info("Report targets listed", { total, page, limit });

    return {
      targets,
      pagination: getPaginationMeta(total, {
        page,
        limit,
        sortBy,
        sortOrder,
      }),
    };
  };
};

export default listReportTargetsUsecase;
