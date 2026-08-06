const listImportFilesUsecase = ({
  importFileModel,
  AuthorizationError,
  getPaginationMeta,
}: any) => {
  const hasReadAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("import-file:read:all") ||
      userPermissions.includes("import-file:manage")
    );
  };

  return async (filters: any, currentUser: any) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const canReadAll = hasReadAllAccess(permissions);

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;

    const scopedFilters = canReadAll
      ? {
          search: filters.search,
          created_by: filters.created_by,
          page,
          limit,
        }
      : {
          search: filters.search,
          created_by: userId,
          page,
          limit,
        };

    const { items, total } = await importFileModel.list(scopedFilters);

    return {
      items,
      pagination: getPaginationMeta(total, {
        page,
        limit,
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    };
  };
};

export default listImportFilesUsecase;
