const toggleUserStatusUsecase = ({ userModel, NotFoundError, AuthorizationError, cacheDelByPattern }: any) => {
  return async ({ id, isActive, currentUser }: any) => {
    const user = await userModel.getUserById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    const permissions = currentUser?.permissions || [];
    const canUpdateUsers =
      permissions.includes('*') ||
      permissions.includes('user:update');

    if (!canUpdateUsers) {
      throw new AuthorizationError('Insufficient permissions to modify user status');
    }

    if (user.roleName === 'super_admin' && currentUser.role !== 'super_admin') {
      throw new AuthorizationError('Cannot modify super admin status');
    }

    const updatedUser = await userModel.toggleUserStatus(id, isActive, currentUser.id);

    if (!isActive) {
      await userModel.clearSessions(id);
      if (cacheDelByPattern) {
        await cacheDelByPattern(`session:${id}:*`);
      }
    }

    return updatedUser;
  };
};

export default toggleUserStatusUsecase;
