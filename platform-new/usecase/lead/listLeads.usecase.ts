const listLeadsUsecase = ({
  leadModel,
  AuthorizationError,
  getPaginationMeta,
}: any) => {
  const hasReadAllAccess = (userPermissions: string[] = []) => {
    return (
      userPermissions.includes("*") ||
      userPermissions.includes("lead:read:all") ||
      userPermissions.includes("lead:manage")
    );
  };

  return async (filters: any, currentUser: any) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;

    // Build filters based on accessibility
    const toBooleanFilter = (value: unknown) => {
      if (typeof value === "boolean") return value;
      if (typeof value !== "string") return undefined;
      if (value.toLowerCase() === "true") return true;
      if (value.toLowerCase() === "false") return false;
      return undefined;
    };

    const queryFilters: any = {
      search: filters.search,
      status: filters.status,
      priority: filters.priority,
      contact_type: filters.contact_type,
      company_id: filters.company_id,
      company_name: filters.company_name,
      city: filters.city,
      state: filters.state,
      designation: filters.designation,
      created_at: filters.created_at,
      created_at_from: filters.created_at_from ?? filters.start_date,
      created_at_to: filters.created_at_to ?? filters.end_date,
      has_email: toBooleanFilter(filters.has_email),
      has_phone: toBooleanFilter(filters.has_phone),
      is_transferred: toBooleanFilter(filters.is_transferred),
      page,
      limit,
    };

    // Apply accessibility filter if provided
    if (filters.accessibility) {
      queryFilters.accessibility = Array.isArray(filters.accessibility) 
        ? filters.accessibility 
        : [filters.accessibility];
    }

    // Apply assigned_to filter if provided
    if (filters.assigned_to) {
      queryFilters.assigned_to = filters.assigned_to;
    }

    // If created_by filter is provided, use it
    if (filters.created_by) {
      queryFilters.created_by = filters.created_by;
    }

    if (filters.accessible_to_user_id) {
      queryFilters.accessible_to_user_id = filters.accessible_to_user_id;
    }

    const canReadAll = hasReadAllAccess(permissions);

    if (!canReadAll) {
      queryFilters.accessible_to = userId;
    }

    const { items, total } = await leadModel.list(queryFilters);

    return {
      items,
      pagination: getPaginationMeta(total, {
        page,
        limit,
        sortBy: "createdAt",
        sortOrder: "desc",
      }),
    };
  };
};

export default listLeadsUsecase;
