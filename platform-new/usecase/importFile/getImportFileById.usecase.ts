const getImportFileByIdUsecase = ({
  importFileModel,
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

  return async (id: string, currentUser: any) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const item = await importFileModel.findById(id);
    if (!item) {
      throw new NotFoundError("Import file not found");
    }

    const canReadAll = hasReadAllAccess(permissions);
    const isOwner = String(item.created_by) === String(userId);

    if (!canReadAll && !isOwner) {
      throw new AuthorizationError("You do not have permission to view this import file");
    }

    return item;
  };
};

export default getImportFileByIdUsecase;
