const updateActivityUsecase = ({
  activityModel,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  logger,
}: any) => {
  const ALLOWED_UPDATE_FIELDS = new Set([
    "name",
    "description",
    "expected_start_date",
    "expected_end_date",
    "files",
  ]);

  return async (
    activityId: string,
    data: any,
    userId: string,
    userPermissions: string[],
  ) => {
    logger.info("Updating activity", {
      userId,
      activityId,
      updateFields: Object.keys(data),
    });

    const payloadKeys = Object.keys(data || {});
    if (!payloadKeys.length) {
      throw new ValidationError("No fields provided for update");
    }

    const disallowedKeys = payloadKeys.filter((key) => !ALLOWED_UPDATE_FIELDS.has(key));
    if (disallowedKeys.length) {
      throw new ValidationError(
        `Invalid update fields: ${disallowedKeys.join(", ")}`,
      );
    }

    if (data.expected_start_date && data.expected_end_date) {
      if (
        new Date(data.expected_end_date) < new Date(data.expected_start_date)
      ) {
        throw new ValidationError(
          "Expected end date cannot be before start date",
        );
      }
    }

    const activity = await activityModel.findById(activityId);
    if (!activity) {
      throw new NotFoundError("Activity not found or has been deleted");
    }

    const canUpdateAll =
      userPermissions.includes("activity:update:all") ||
      userPermissions.includes("activity:manage") ||
      userPermissions.includes("*");

    if (!canUpdateAll) {
      const isCreator = activity.created_by === userId;
      const hasOwnPermission = userPermissions.includes("activity:update:own");

      if (!hasOwnPermission || !isCreator) {
        logger.warn("Unauthorized activity update attempt", {
          activityId,
          userId,
          isCreator,
          hasOwnPermission,
        });
        throw new AuthorizationError(
          "You do not have permission to update this activity",
        );
      }
    }

    const changes = activityModel.detectChanges(activity, data);

    if (!changes.hasChanges) {
      logger.info("No changes detected, returning existing activity", {
        activityId,
      });
      return {
        activity,
        changes,
        message: "No changes detected. Activity is already up to date.",
      };
    }

    const updatedActivity = await activityModel.update(
      activityId,
      data,
      userId,
    );

    if (!updatedActivity) {
      throw new NotFoundError("Activity not found after update");
    }

    logger.info("Activity updated successfully", {
      activityId: updatedActivity?.id,
      userId,
      changedFields: changes.changedFields,
    });

    return {
      activity: updatedActivity,
      changes,
      message: `Activity updated successfully. ${changes.changedFields.length} field(s) changed: ${changes.changedFields.join(", ")}`,
    };
  };
};

export default updateActivityUsecase;
