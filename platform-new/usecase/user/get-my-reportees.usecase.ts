const getMyReporteesUsecase = ({ userModel, getPaginationMeta, AuthorizationError }: any) => {
  return async (params: any) => {
    const { currentUser, query, pagination } = params;

    const permissions = currentUser?.permissions || [];
    const canReadUsers =
      permissions.includes('*') ||
      permissions.includes('user:read');

    if (!canReadUsers) {
      throw new AuthorizationError('Insufficient permissions to view reportees');
    }

    const isSuperAdmin = currentUser.role === 'super_admin';

    const filters = {
      search: query.search,
      managerId: isSuperAdmin ? undefined : currentUser.id,
    };

    const { users, total } = await userModel.getMyReportees(filters, pagination.page, pagination.limit);

    const meta = getPaginationMeta(total, pagination);

    return { users, pagination: meta };
  };
};

export default getMyReporteesUsecase;
