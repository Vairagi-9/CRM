const deleteActivityUsecase = ({
  activityModel,
  sendNotificationsUsecase,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  logger,
}: any) => {
  const deleteSingle = async (
    activityId: string,
    userId: string,
    userPermissions: string[],
    force: boolean = false,
  ) => {
    logger.info("Deleting single activity", { userId, activityId, force });
 
    const canDeleteAll =
      userPermissions.includes("activity:delete:all") ||
      userPermissions.includes("activity:manage") ||
      userPermissions.includes("*");
 
    const canDeleteOwn =
      userPermissions.includes("activity:delete:own") || canDeleteAll;
 
    if (!canDeleteAll && !canDeleteOwn) {
      logger.warn("Unauthorized activity delete attempt - no permission", {
        activityId,
        userId,
        permissions: userPermissions,
      });
      throw new AuthorizationError(
        "You do not have permission to delete activities",
      );
    }
 
    const activity = await activityModel.findById(activityId);
    if (!activity) {
      throw new NotFoundError("Activity not found or has been deleted");
    }
 
    if (!canDeleteAll) {
      const isCreator = activity.created_by === userId;
 
      if (!isCreator) {
        logger.warn("Unauthorized activity deletion - not creator", {
          activityId,
          userId,
          createdBy: activity.created_by,
        });
        throw new AuthorizationError(
          "You can only delete activities you created",
        );
      }
    }
 
    const projectInfo = activity.project_id
      ? await activityModel.getProjectById(activity.project_id)
      : null;
    const userInfo = await activityModel.getUserInfo(userId);
 
    const deletionResult = await activityModel.hardDeleteActivity(
      activityId,
      userId,
    );
 
    if (!deletionResult.success) {
      throw new Error(deletionResult.error || "Failed to delete activity");
    }
 
    const deletionInfo = {
      activityId: activity.id,
      activityName: activity.name,
      projectId: activity.project_id,
      projectName: projectInfo?.name || null,
      deletedBy: userInfo?.name || "Unknown",
      deletedAt: new Date(),
      relatedDataCleaned: deletionResult.relatedDataCleaned || [],
      wasForced: force,
    };
 
    logger.info("Activity permanently deleted", {
      activityId,
      userId,
      activityName: activity.name,
      projectId: activity.project_id,
      relatedDataCleaned: deletionResult.relatedDataCleaned,
      force,
    });

    await sendNotificationsUsecase({
      userIds: [activity.created_by].filter(Boolean),
      title: "Activity Deleted",
      body: `Activity "${activity.name}" was deleted${projectInfo?.name ? ` from project "${projectInfo.name}"` : ""}.`,
      data: {
        type: "activity_deleted",
        activityId: activity.id,
        projectId: activity.project_id,
        deletedByUserId: userId,
        wasForced: force,
      },
    });

    return {
      message: `Activity "${activity.name}" has been permanently deleted${force ? " (forced)" : ""}`,
      deletionInfo,
    };
  };
 
  const deleteMultiple = async (
    activityIds: string[],
    userId: string,
    userPermissions: string[],
    force: boolean = false,
  ) => {
    logger.info("Bulk deleting activities", {
      userId,
      activityCount: activityIds.length,
      force,
      activityIds: activityIds.slice(0, 10),
    });
 
    if (!Array.isArray(activityIds) || activityIds.length === 0) {
      throw new ValidationError(
        "Activity IDs array is required and cannot be empty",
      );
    }
 
    if (activityIds.length > 100) {
      throw new ValidationError(
        "Cannot delete more than 100 activities at once",
      );
    }
 
    const uniqueIds = [...new Set(activityIds)].filter(
      (id) => typeof id === "string" && id.length > 0,
    );
 
    if (uniqueIds.length === 0) {
      throw new ValidationError("No valid activity IDs provided");
    }
 
    const canDeleteAll =
      userPermissions.includes("activity:delete:all") ||
      userPermissions.includes("activity:manage") ||
      userPermissions.includes("*");
 
    const canDeleteOwn =
      userPermissions.includes("activity:delete:own") || canDeleteAll;
 
    if (!canDeleteAll && !canDeleteOwn) {
      throw new AuthorizationError(
        "You do not have permission to delete activities",
      );
    }
 
    const results = {
      successful: [] as any[],
      failed: [] as any[],
      notFound: [] as string[],
      unauthorized: [] as any[],
      summary: {
        total: uniqueIds.length,
        deleted: 0,
        failed: 0,
        notFound: 0,
        unauthorized: 0,
      },
    };
 
    const loadedActivities: any[] = [];
    for (const activityId of uniqueIds) {
      const activity = await activityModel.findById(activityId);
      if (activity) {
        loadedActivities.push(activity);
      }
    }
 
    loadedActivities.sort((a, b) => {
      const aTime = new Date(a.created_at).getTime();
      const bTime = new Date(b.created_at).getTime();
      return bTime - aTime;
    });
 
    const orderedIds = [
      ...loadedActivities.map((activity) => activity.id),
      ...uniqueIds.filter(
        (id) => !loadedActivities.some((activity) => activity.id === id),
      ),
    ];
 
    for (const activityId of orderedIds) {
      try {
        const activity = await activityModel.findById(activityId);
 
        if (!activity) {
          results.notFound.push(activityId);
          results.summary.notFound++;
          continue;
        }
 
        if (!canDeleteAll) {
          const isCreator = activity.created_by === userId;
 
          if (!isCreator) {
            results.unauthorized.push({
              activityId,
              activityName: activity.name,
              error: "You can only delete activities you created",
              reason: "insufficient_permissions",
            });
            results.summary.unauthorized++;
            continue;
          }
        }
 
        const deletionResult = await activityModel.hardDeleteActivity(
          activityId,
          userId,
        );
 
        if (deletionResult.success) {
          await sendNotificationsUsecase({
            userIds: [activity.created_by].filter(Boolean),
            title: "Activity Deleted",
            body: `Activity "${activity.name}" was deleted${activity.project_name ? ` from project "${activity.project_name}"` : ""}.`,
            data: {
              type: "activity_deleted",
              activityId: activity.id,
              projectId: activity.project_id,
              deletedByUserId: userId,
              wasForced: force,
            },
          });

          results.successful.push({
            activityId,
            activityName: activity.name,
            projectId: activity.project_id,
            projectName: activity.project_name,
            relatedDataCleaned: deletionResult.relatedDataCleaned || [],
          });
          results.summary.deleted++;
        } else {
          results.failed.push({
            activityId,
            activityName: activity.name,
            error: deletionResult.error || "Unknown error",
            reason: "deletion_failed",
          });
          results.summary.failed++;
        }
      } catch (error) {
        const err = error as Error;
 
        let activityName = "Unknown";
        try {
          const activity = await activityModel.findById(activityId);
          activityName = activity?.name || "Unknown";
        } catch {}
 
        if (err.message.includes("not found")) {
          results.notFound.push(activityId);
          results.summary.notFound++;
        } else if (
          err.message.includes("permission") ||
          err.message.includes("authorized")
        ) {
          results.unauthorized.push({
            activityId,
            activityName,
            error: err.message,
            reason: "insufficient_permissions",
          });
          results.summary.unauthorized++;
        } else {
          results.failed.push({
            activityId,
            activityName,
            error: err.message,
            reason: "system_error",
          });
          results.summary.failed++;
        }
      }
    }
 
    logger.info("Bulk deletion completed", {
      userId,
      summary: results.summary,
    });
 
    return {
      message: `Bulk deletion completed: ${results.summary.deleted} deleted, ${results.summary.failed + results.summary.unauthorized + results.summary.notFound} failed`,
      results,
      isBulk: true,
    };
  };
 
  return async (
    activityIdOrIds: string | string[],
    userId: string,
    userPermissions: string[],
    force: boolean = false,
  ) => {
    if (Array.isArray(activityIdOrIds)) {
      return deleteMultiple(activityIdOrIds, userId, userPermissions, force);
    }
 
    return deleteSingle(activityIdOrIds, userId, userPermissions, force);
  };
};
 
export default deleteActivityUsecase;
 
 
