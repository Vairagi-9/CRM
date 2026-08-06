import {
  notifyLeadAccessGranted,
  notifyLeadAssignment,
  resolveLeadAccessibilityNotificationUserIds,
} from "./leadNotifications";
import { syncLeadAccessibilityWithAssignedUsers } from "./leadAccess";

const updateLeadUsecase = ({
  leadModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  const hasUpdateAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("lead:update:all") ||
      userPermissions.includes("lead:manage")
    );
  };

  return async (
    leadId: string,
    data: {
      description?: string;
      accessibility?: string[];
      assigned_users?: string[];
      priority?: "low" | "medium" | "high";
    },
    currentUser: any,
  ) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    // Check if lead exists
    const existingLead = await leadModel.findById(leadId);
    if (!existingLead) {
      throw new NotFoundError("Lead not found");
    }

    const canUpdateAll = hasUpdateAllAccess(permissions);

    if (!canUpdateAll) {
      const existingAccessibility = Array.isArray(existingLead.accessibility) 
        ? existingLead.accessibility 
        : [];

      // Check if user has permission to update this lead
      const canUpdate =
        existingLead.created_by === userId ||
        existingAccessibility.includes("all") ||
        (existingAccessibility.includes("selected") && existingAccessibility.includes(userId));

      if (!canUpdate) {
        throw new AuthorizationError("You don't have permission to update this lead");
      }
    }

    if (data.assigned_users !== undefined && !Array.isArray(data.assigned_users)) {
      throw new ValidationError("Assigned users must be an array of user IDs");
    }

    if (data.accessibility !== undefined && !Array.isArray(data.accessibility)) {
      throw new ValidationError("Accessibility must be an array");
    }

    const assignedUsersProvided = Array.isArray(data.assigned_users);
    const accessibilityProvided = Array.isArray(data.accessibility);
    const nextAccessibility = assignedUsersProvided
      ? syncLeadAccessibilityWithAssignedUsers({
          accessibility: accessibilityProvided ? data.accessibility : existingLead.accessibility,
          assignedUsers: data.assigned_users,
        })
      : data.accessibility;
    const existingAssignedUserIds = new Set(
      (Array.isArray(existingLead.assigned_users) ? existingLead.assigned_users : [])
        .map((uid: any) => String(uid || "").trim())
        .filter(Boolean),
    );
    const nextAssignedUserIds = new Set(
      (Array.isArray(data.assigned_users) ? data.assigned_users : [])
        .map((uid: any) => String(uid || "").trim())
        .filter(Boolean),
    );

    // Validate accessibility values
    if (nextAccessibility && Array.isArray(nextAccessibility)) {
      const validAccessibilityValues = ["all", "me", "selected"];
      
      // Check if 'selected' is present
      const hasSelected = nextAccessibility.includes("selected");
      
      // Filter out valid keywords
      const userIds = nextAccessibility.filter(
        (value) => !validAccessibilityValues.includes(value)
      );
      
      // If 'selected' is present, there should be at least one user ID
      if (hasSelected && userIds.length === 0) {
        throw new ValidationError(
          "When accessibility includes 'selected', at least one user ID must be provided in the accessibility array"
        );
      }
      
      // Validate user IDs exist
      if (userIds.length > 0) {
        const users = await Promise.all(
          userIds.map((uid) => userModel.getUserById(uid)),
        );

        const invalidUsers = users.filter((user) => !user);
        if (invalidUsers.length > 0) {
          throw new ValidationError("Some user IDs in accessibility array do not exist");
        }
      }
    }

    // Validate assigned_users if provided (separate from accessibility)
    if (data.assigned_users && Array.isArray(data.assigned_users)) {
      if (data.assigned_users.length > 0) {
        // Verify all user IDs exist
        const users = await Promise.all(
          data.assigned_users.map((uid) => userModel.getUserById(uid)),
        );

        const invalidUsers = users.filter((user) => !user);
        if (invalidUsers.length > 0) {
          throw new ValidationError("Some assigned users do not exist");
        }
      }
    }

    if (data.priority !== undefined) {
      const allowedPriorities = new Set(["low", "medium", "high"]);
      if (!allowedPriorities.has(data.priority)) {
        throw new ValidationError("Priority must be one of: low, medium, high");
      }
    }

    // Update the lead (NO STATUS UPDATE - must use follow-up API for status changes)
    const updatedLead = await leadModel.update(leadId, {
      description: data.description,
      accessibility: nextAccessibility,
      assigned_users: data.assigned_users,
      priority: data.priority,
      updated_by: userId,
    });

    if (updatedLead) {
      try {
        if (Array.isArray(data.assigned_users)) {
          const newlyAssignedUserIds = data.assigned_users.filter(
            (uid) => !existingAssignedUserIds.has(uid),
          );

          await notifyLeadAssignment({
            lead: updatedLead,
            assignedUserIds: newlyAssignedUserIds,
            userModel,
            sendNotificationsUsecase,
            actorUserId: userId,
          });
        }

        if (Array.isArray(nextAccessibility)) {
          const [previousAccessibleUserIds, nextAccessibleUserIds] = await Promise.all([
            resolveLeadAccessibilityNotificationUserIds({
              accessibility: existingLead.accessibility,
              userModel,
            }),
            resolveLeadAccessibilityNotificationUserIds({
              accessibility: nextAccessibility,
              userModel,
            }),
          ]);
          const previousAccessibleUserIdSet = new Set(previousAccessibleUserIds);
          const excludedUserIds = new Set([
            ...existingAssignedUserIds,
            ...nextAssignedUserIds,
            String(existingLead.created_by || "").trim(),
          ].filter(Boolean));
          const newlyAccessibleUserIds = nextAccessibleUserIds.filter(
            (uid) => !previousAccessibleUserIdSet.has(uid) && !excludedUserIds.has(uid),
          );

          await notifyLeadAccessGranted({
            lead: updatedLead,
            accessibleUserIds: newlyAccessibleUserIds,
            userModel,
            sendNotificationsUsecase,
            actorUserId: userId,
          });
        }
      } catch (notificationError: any) {
        logger?.warn?.("Lead updated but notification dispatch failed", {
          leadId,
          error: notificationError?.message,
        });
      }
    }

    return updatedLead;
  };
};

export default updateLeadUsecase;
