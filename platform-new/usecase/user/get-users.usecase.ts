const getUsersUsecase = ({ userModel, getPaginationMeta, AuthorizationError }: any) => {
  return async (params: any) => {
    const { currentUser, query, pagination } = params;

    const permissions = currentUser?.permissions || [];
    const canReadUsers =
      permissions.includes('*') ||
      permissions.includes('user:read');

    const canReadOwn =
      permissions.includes('*') ||
      permissions.includes('user:read:own') ||
      permissions.includes('user:read');

    if (!canReadOwn) {
      throw new AuthorizationError('Insufficient permissions to view users list');
    }

    const filters = {
      search: query.search,
      roleId: query.roleId,
      roleName: query.roleName,
      department: query.department,
      managerId: query.managerId,
      updatedBy: query.updatedBy,
      isActive: query.isActive === 'true' ? true : query.isActive === 'false' ? false : undefined,
      getAllUser: query.getAllUser === 'true' ? true : undefined,
      createdFrom: query.createdFrom ? new Date(query.createdFrom) : undefined,
      createdTo: query.createdTo ? new Date(query.createdTo) : undefined,
      excludeUserId: query.excludeUserId,
      excludeRole: query.excludeRole,
      updatedFrom: query.updatedFrom ? new Date(query.updatedFrom) : undefined,
      updatedTo: query.updatedTo ? new Date(query.updatedTo) : undefined,
      ...(!canReadUsers ? { createdBy: currentUser.id } : {}),
    };

    const { users, total } = await userModel.getAllUsers(filters, pagination.page, pagination.limit);

    const meta = getPaginationMeta(total, pagination);

    return { users, pagination: meta };
  };
};

export default getUsersUsecase;
