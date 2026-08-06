const bulkDeleteImportFilesController = ({
  bulkDeleteImportFilesUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info("POST /import-files/bulk-delete - request", {
      count: req.body.ids?.length,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteImportFilesUsecase(
      req.body.ids,
      user.id,
      user.permissions ?? [],
    );

    const linkedToLeadsReason = "contact(s) from this file are linked to leads";
    const getLinkedFileContactCount = (entry: { reason: string; linkedFileContactCount?: number }) => {
      const explicitCount = Number(entry.linkedFileContactCount);
      if (Number.isFinite(explicitCount) && explicitCount > 0) {
        return explicitCount;
      }

      const parsedCount = Number(entry.reason.match(/(\d+)\s+contact\(s\)/)?.[1]);
      return Number.isFinite(parsedCount) ? parsedCount : 0;
    };
    const linkedFileContactCount = result.failed.reduce(
      (total: number, entry: { reason: string; linkedFileContactCount?: number }) => {
        if (!entry.reason.includes(linkedToLeadsReason)) {
          return total;
        }

        return total + getLinkedFileContactCount(entry);
      },
      0,
    );
    const failureSummary = result.failed.reduce(
      (summary: Record<string, number>, entry: { id: string; reason: string; linkedFileContactCount?: number }) => {
        // Extract base reason for grouping (remove dynamic numbers)
        let baseReason = entry.reason;
        
        // Check if reason contains linked file-contact count
        if (entry.reason.includes(linkedToLeadsReason)) {
          baseReason = "Linked to leads";
        }
        
        summary[baseReason] = (summary[baseReason] ?? 0) + (
          baseReason === "Linked to leads"
            ? getLinkedFileContactCount(entry)
            : 1
        );
        return summary;
      },
      {} as Record<string, number>,
    );

    const summaryParts: string[] = [];
    
    // Add deleted count
    if (result.deleted > 0) {
      summaryParts.push(`${result.deleted} deleted`);
    }
    
    // Add failure counts
    Object.entries(failureSummary).forEach(([reason, count]) => {
      if (reason === "Linked to leads") {
        summaryParts.push(`${count} file contact${count === 1 ? "" : "s"} linked to leads`);
        return;
      }

      summaryParts.push(`${count} ${reason.toLowerCase()}`);
    });

    // Build appropriate message
    let message = "";
    if (result.deleted === 0 && result.failed.length === 0) {
      message = "No import files to delete";
    } else if (result.deleted === 0 && result.failed.length > 0) {
      message = `Failed to delete: ${summaryParts.join(", ")}`;
    } else if (result.deleted > 0 && result.failed.length === 0) {
      message = `Successfully deleted ${result.deleted} import file(s)`;
    } else {
      message = `Bulk delete completed: ${summaryParts.join(", ")}`;
    }

    logger.info("POST /import-files/bulk-delete - completed", {
      deleted: result.deleted,
      failed: result.failed.length,
      linkedFileContactCount,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    // Return appropriate response based on outcome
    if (result.deleted === 0 && result.failed.length > 0) {
      // All failed - return with appropriate status
      return ApiResponseHandler.success(
        res,
        result,
        message,
      );
    }

    return ApiResponseHandler.success(
      res,
      result,
      message,
    );
  });
};

export default bulkDeleteImportFilesController;
