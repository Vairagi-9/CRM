const toggleUserEmailSentUsecase = ({ userModel, NotFoundError, AuthorizationError }: any) => {
  return async ({ id, emailSent, currentUser }: any) => {
    const user = await userModel.getUserById(id);
    if (!user) {
      throw new NotFoundError('User');
    }

    const permissions = currentUser?.permissions || [];
    const canUpdateUsers =
      permissions.includes('*') ||
      permissions.includes('user:update');

    if (!canUpdateUsers) {
      throw new AuthorizationError('Insufficient permissions to modify daily email preference');
    }

    if (user.roleName === 'super_admin' && currentUser.role !== 'super_admin') {
      throw new AuthorizationError('Cannot modify super admin daily email preference');
    }

    return userModel.toggleDailyEmailPreference(id, emailSent, currentUser.id);
  };
};

export default toggleUserEmailSentUsecase;
