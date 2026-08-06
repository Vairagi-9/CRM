const listInvoicesUsecase = ({
  invoiceModel,
  getPaginationMeta,
  logger,
}: any) => {
  return async (
    filters: any,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const canReadAll =
      userRole === "super_admin" ||
      userRole === "admin" ||
      userPermissions.includes("*") ||
      userPermissions.includes("invoice:manage") ||
      userPermissions.includes("invoice:read");

    const canReadAssigned = userPermissions.includes("invoice:read:assigned");

    if (!canReadAll) {
      if (canReadAssigned) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = "assigned";
      } else {
        logger.warn("User lacks invoice read permissions, returning empty list", {
          userId,
        });
        return {
          invoices: [],
          pagination: getPaginationMeta(0, {
            page: filters.page ?? 1,
            limit: filters.limit ?? 20,
            sortBy: filters.sortBy ?? "created_at",
            sortOrder: filters.sortOrder ?? "desc",
          }),
        };
      }
    }

    const { invoices, total } = await invoiceModel.findAll(filters);

    return {
      invoices,
      pagination: getPaginationMeta(total, {
        page: filters.page ?? 1,
        limit: filters.limit ?? 20,
        sortBy: filters.sortBy ?? "created_at",
        sortOrder: filters.sortOrder ?? "desc",
      }),
    };
  };
};

export default listInvoicesUsecase;
