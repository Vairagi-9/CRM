const getLeadByIdUsecase = ({
  leadModel,
  AuthorizationError,
  NotFoundError,
}: any) => {
  const hasReadAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("lead:read:all") ||
      userPermissions.includes("lead:manage")
    );
  };

  return async (leadId: string, currentUser: any) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const lead = await leadModel.findById(leadId);
    if (!lead) {
      throw new NotFoundError("Lead not found");
    }

    const canReadAll = hasReadAllAccess(permissions);

    if (canReadAll) {
      return lead;
    }

    const accessibility = Array.isArray(lead.accessibility) ? lead.accessibility : [];
    const assignedUsers = Array.isArray(lead.assigned_users) ? lead.assigned_users : [];

    // Check accessibility
    const hasAccess =
      accessibility.includes("all") ||  // Public - everyone can see
      lead.created_by === userId ||  // Creator always has access
      (accessibility.includes("selected") && accessibility.includes(userId)) ||  // User ID in accessibility array
      assignedUsers.includes(userId);  // Assigned users can see assigned leads

    if (!hasAccess) {
      throw new AuthorizationError("You don't have permission to view this lead");
    }

    return lead;
  };
};

export default getLeadByIdUsecase;
