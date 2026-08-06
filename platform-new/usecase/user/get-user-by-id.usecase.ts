const getUserByIdUsecase = ({ userModel, NotFoundError, AuthorizationError }: any) => {
  return async ({ id, currentUser }: any) => {
    const user = await userModel.getUserById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    const isOwnProfile = currentUser.id === id;
    const permissions = currentUser?.permissions || [];
    const canReadUsers =
      permissions.includes('*') ||
      permissions.includes('user:read');
    const canReadOwn =
      permissions.includes('*') ||
      permissions.includes('user:read:own') ||
      permissions.includes('user:read');

    if (isOwnProfile && !canReadOwn) {
      throw new AuthorizationError('Insufficient permissions to view this user');
    }

    if (!isOwnProfile) {
      const isCreatedByMe = user.createdBy === currentUser.id;
      if (isCreatedByMe && !canReadOwn) {
        throw new AuthorizationError('Insufficient permissions to view this user');
      }
      if (!isCreatedByMe && !canReadUsers) {
        throw new AuthorizationError('Insufficient permissions to view this user');
      }
    }

    return user;
  };
};

export default getUserByIdUsecase;
