export interface CurrentUser {
  id: string;
  role?: string;
  permissions?: string[];
}

const bulkDeleteFileContactsUsecase = ({
  fileContactModel,
  AuthorizationError,
  logger,
}: any) => {
  return async (ids: string[], currentUser: CurrentUser) => {
    if (!ids || ids.length === 0) {
      throw new Error("At least one file contact ID is required");
    }

    // Check explicit permission - NO role bypass
    const permissions = Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];
    const canDelete = permissions.includes("contact:or:delete");

    if (!canDelete) {
      throw new AuthorizationError(
        "You do not have permission to delete file contacts. Requires 'contact:or:delete' permission.",
      );
    }

    const results: { deleted: string[]; failed: Array<{ id: string; reason: string }> } = {
      deleted: [],
      failed: [],
    };

    for (const id of ids) {
      try {
        const fileContact = await fileContactModel.findById(id);

        if (!fileContact) {
          results.failed.push({ id, reason: "File contact not found" });
          continue;
        }

        // Hard delete the file contact
        const deleted = await fileContactModel.delete(id);
        if (deleted) {
          results.deleted.push(id);
        } else {
          results.failed.push({ id, reason: "Delete failed" });
        }
      } catch (error: any) {
        logger.error("Failed to delete file contact", { id, error: error?.message });
        results.failed.push({ id, reason: error?.message ?? "Unknown error" });
      }
    }

    logger.info("Bulk delete file contacts completed", {
      userId: currentUser.id,
      requested: ids.length,
      deleted: results.deleted.length,
      failed: results.failed.length,
    });

    return {
      data: {
        deleted: results.deleted.length,
        failed: results.failed,
      },
      message:
        results.failed.length === 0
          ? `${results.deleted.length} file contact${results.deleted.length === 1 ? "" : "s"} deleted successfully`
          : `${results.deleted.length} deleted, ${results.failed.length} failed`,
    };
  };
};

export default bulkDeleteFileContactsUsecase;