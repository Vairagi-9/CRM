const getImportFileStateAnalyticsUsecase = ({
  importFileModel,
  AuthorizationError,
}: any) => {
  const hasReadAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("import-file:read:all") ||
      userPermissions.includes("import-file:read:own") ||
      userPermissions.includes("import-file:manage")
    );
  };

  return async (
    filters: {
      state?: string;
      created_by?: string;
      from?: string;
      to?: string;
    },
    currentUser: any,
  ) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const canReadAll = hasReadAllAccess(permissions);

    const effectiveFilters = {
      ...filters,
      created_by: canReadAll ? filters.created_by : userId,
    };

    const analytics = await importFileModel.getStateAnalytics(effectiveFilters);

    return {
      filters: effectiveFilters,
      analytics,
    };
  };
};

export default getImportFileStateAnalyticsUsecase;
