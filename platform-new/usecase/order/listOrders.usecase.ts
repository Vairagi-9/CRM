const listOrdersUsecase = ({ orderModel, getPaginationMeta, AuthorizationError, logger }: any) => {
  return async (filters: any, userId: string, userPermissions: string[]) => {
    const canReadAll =
      userPermissions.includes("*") ||
      userPermissions.includes("order:read");
    const canReadOwn = userPermissions.includes("order:read:own");

    if (!canReadAll && !canReadOwn) {
      logger.warn("Unauthorized order list attempt", { userId });
      throw new AuthorizationError("You do not have permission to view orders.");
    }

    const scopedFilters = { ...filters };
    if (!canReadAll && canReadOwn) {
      scopedFilters.own_user_id = userId;
    }

    const { orders, total } = await orderModel.findAll(scopedFilters);

    logger.info("Orders fetched", { userId, total, page: filters.page ?? 1 });

    const pagination = getPaginationMeta(total, {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      sortBy: filters.sortBy ?? "created_at",
      sortOrder: filters.sortOrder ?? "desc",
    });

    return { orders, pagination };
  };
};

export default listOrdersUsecase;
