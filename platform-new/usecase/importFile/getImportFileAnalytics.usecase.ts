const getImportFileAnalyticsUsecase = ({
  importFileModel,
  fileContactModel,
  AuthorizationError,
  NotFoundError,
}: any) => {
  const hasReadAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("import-file:read:all") ||
      userPermissions.includes("import-file:manage")
    );
  };

  return async (importFileId: string, currentUser: any) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const importFile = await importFileModel.findById(importFileId);
    if (!importFile) {
      throw new NotFoundError("Import file not found");
    }

    const canReadAll = hasReadAllAccess(permissions);
    const isOwner = String(importFile.created_by) === String(userId);

    if (!canReadAll && !isOwner) {
      throw new AuthorizationError("You do not have permission to view this import file");
    }

    const analytics = await fileContactModel.getAnalyticsByImportFileId(importFileId);

    return {
      import_file: importFile,
      analytics,
    };
  };
};

export default getImportFileAnalyticsUsecase;
