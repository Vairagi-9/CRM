const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkDeleteCompaniesUsecase = ({ companyModel, logger }: any) => {
  return async (ids: unknown[], userId: string) => {
    const requestedIds = Array.isArray(ids) ? ids : [];

    logger.info("Bulk soft delete companies started", {
      count: requestedIds.length,
      userId,
    });

    const deletedIds: string[] = [];
    const failed: { id: string; reason: string }[] = [];
    const processedIds = new Set<string>();

    for (const rawId of requestedIds) {
      const companyId = typeof rawId === "string" ? rawId.trim() : "";

      if (!companyId) {
        failed.push({ id: String(rawId ?? ""), reason: "Missing company ID" });
        continue;
      }

      if (!UUID_REGEX.test(companyId)) {
        failed.push({ id: companyId, reason: "Invalid company ID format" });
        continue;
      }

      if (processedIds.has(companyId)) {
        failed.push({ id: companyId, reason: "Duplicate company ID" });
        continue;
      }

      processedIds.add(companyId);

      try {
        const company = await companyModel.findById(companyId);

        if (!company) {
          failed.push({ id: companyId, reason: "Company not found" });
          continue;
        }

        await companyModel.softDelete(companyId, userId);
        deletedIds.push(companyId);
      } catch (error: any) {
        logger.error("Unexpected error during company bulk soft delete", {
          companyId,
          userId,
          error: error.message,
        });
        failed.push({ id: companyId, reason: "Internal error" });
      }
    }

    logger.info("Bulk soft delete companies completed", {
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

export default bulkDeleteCompaniesUsecase;
