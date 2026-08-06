const listFileContactsByImportFileUsecase = ({
  importFileModel,
  fileContactModel,
  AuthorizationError,
  NotFoundError,
  getPaginationMeta,
}: any) => {
  const hasReadAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("file-contact:read:all") ||
      userPermissions.includes("file-contact:manage")
    );
  };

  return async (importFileId: string, filters: any, currentUser: any) => {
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
      throw new AuthorizationError("You do not have permission to view contacts from this import file");
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const { items, total } = await fileContactModel.listByImportFileId(importFileId, {
      search: filters.search,
      status: filters.status,
      company_id: filters.company_id,
      company_name: filters.company_name,
      city: filters.city,
      state: filters.state,
      designation: filters.designation,
      created_by: filters.created_by,
      start_date: filters.start_date,
      end_date: filters.end_date,
      has_email: filters.has_email,
      has_phone: filters.has_phone,
      is_transferred_to_lead: filters.is_transferred_to_lead,
      page,
      limit,
    });
    const fields =
      typeof fileContactModel.getFieldSummaryByImportFileId === "function"
        ? await fileContactModel.getFieldSummaryByImportFileId(importFileId)
        : { standard: [], metadata: [] };

    return {
      importFile,
      items,
      fields,
      pagination: getPaginationMeta(total, {
        page,
        limit,
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    };
  };
};

export default listFileContactsByImportFileUsecase;
