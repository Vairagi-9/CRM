const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkDeleteImportFilesUsecase = ({
  importFileModel,
  AuthorizationError,
  logger,
}: any) => {
  const hasDeleteAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("import-file:delete:all") ||
      userPermissions.includes("import-file:manage")
    );
  };

  const hasDeleteOwnAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("import-file:delete:own") ||
      userPermissions.includes("import-file:delete:all") ||
      userPermissions.includes("import-file:manage")
    );
  };

  return async (
    ids: unknown[],
    userId: string,
    userPermissions: string[],
  ) => {
    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const canDeleteOwn = hasDeleteOwnAccess(userPermissions);
    if (!canDeleteOwn) {
      throw new AuthorizationError("You do not have permission to delete import files");
    }

    const requestedIds = Array.isArray(ids) ? ids : [];

    logger.info("Bulk delete import files started", {
      count: requestedIds.length,
      userId,
    });

    const deletedIds: string[] = [];
    const failed: { id: string; reason: string; linkedFileContactCount?: number }[] = [];
    const processedIds = new Set<string>();
    const canDeleteAll = hasDeleteAllAccess(userPermissions);

    for (const rawId of requestedIds) {
      const importFileId = typeof rawId === "string" ? rawId.trim() : "";

      // Validation: Missing ID
      if (!importFileId) {
        failed.push({ id: String(rawId ?? ""), reason: "Missing import file ID" });
        continue;
      }

      // Validation: UUID format
      if (!UUID_REGEX.test(importFileId)) {
        failed.push({ id: importFileId, reason: "Invalid import file ID format" });
        continue;
      }

      // Validation: Duplicate ID
      if (processedIds.has(importFileId)) {
        failed.push({ id: importFileId, reason: "Duplicate import file ID" });
        continue;
      }

      processedIds.add(importFileId);

      try {
        // Retrieve import file for authorization check
        const importFile = await importFileModel.findById(importFileId);

        if (!importFile) {
          failed.push({ id: importFileId, reason: "Import file not found" });
          continue;
        }

        // Authorization: Check ownership (unless user has delete:all access)
        const isOwner = String(importFile.created_by) === String(userId);
        if (!canDeleteAll && !isOwner) {
          failed.push({ id: importFileId, reason: "Permission denied" });
          continue;
        }

        // Delegate to model for transaction and cascading delete
        const deletionResult = await importFileModel.hardDeleteImportFile(importFileId);

        logger.info("Deletion result for import file", {
          importFileId,
          success: deletionResult.success,
          error: deletionResult.error,
          linkedFileContactCount: deletionResult.linkedFileContactCount ?? deletionResult.linkedLeadsCount,
        });

        if (!deletionResult.success) {
          failed.push({
            id: importFileId,
            reason: deletionResult.error || "Internal error",
            linkedFileContactCount: deletionResult.linkedFileContactCount ?? deletionResult.linkedLeadsCount,
          });
          continue;
        }

        deletedIds.push(importFileId);

        logger.info("Import file deleted successfully", {
          importFileId,
          userId,
          deletedFileContacts: deletionResult.deletedFileContacts,
        });
      } catch (error: any) {
        logger.error("Unexpected error during import file deletion", {
          importFileId,
          userId,
          error: error.message,
        });
        failed.push({ id: importFileId, reason: "Internal error" });
      }
    }

    logger.info("Bulk delete import files completed", {
      deleted: deletedIds.length,
      failed: failed.length,
      userId,
    });

    return {
      deleted: deletedIds.length,
      deletedIds,
      failed,
    };
  };
};

export default bulkDeleteImportFilesUsecase;
