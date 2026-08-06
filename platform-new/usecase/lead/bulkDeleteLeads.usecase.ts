export interface CurrentUser {
  id: string;
  role?: string;
  permissions?: string[];
}

const bulkDeleteLeadsUsecase = ({
  leadModel,
  AuthorizationError,
  logger,
}: any) => {
  return async (ids: string[], currentUser: CurrentUser) => {
    if (!ids || ids.length === 0) {
      throw new Error("At least one lead ID is required");
    }

    // Check explicit permission - NO role bypass
    const permissions = Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];
    const canDelete = permissions.includes("contact:or:delete");

    if (!canDelete) {
      throw new AuthorizationError(
        "You do not have permission to delete leads. Requires 'contact:or:delete' permission.",
      );
    }

    const results: { deleted: string[]; failed: Array<{ id: string; reason: string }> } = {
      deleted: [],
      failed: [],
    };

    for (const id of ids) {
      try {
        const lead = await leadModel.findById(id);

        if (!lead) {
          results.failed.push({ id, reason: "Lead not found" });
          continue;
        }

        // Hard delete the lead
        const deleted = await leadModel.delete(id);
        if (deleted) {
          results.deleted.push(id);
        } else {
          results.failed.push({ id, reason: "Delete failed" });
        }
      } catch (error: any) {
        logger.error("Failed to delete lead", { id, error: error?.message });
        results.failed.push({ id, reason: error?.message ?? "Unknown error" });
      }
    }

    logger.info("Bulk delete leads completed", {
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
          ? `${results.deleted.length} lead${results.deleted.length === 1 ? "" : "s"} deleted successfully`
          : `${results.deleted.length} deleted, ${results.failed.length} failed`,
    };
  };
};

export default bulkDeleteLeadsUsecase;