const setNewPasswordUsecase = ({ AuthModel, userModel, comparePassword, hashPassword, validatePasswordStrength, ValidationError, AuthenticationError, cacheDelByPattern }: any) => {
  return async ({ userId, currentPassword, newPassword, currentSessionId }: any): Promise<void> => {
    validatePasswordStrength(newPassword);

    const user = await AuthModel.findById(userId);
    if (!user) {
      throw new AuthenticationError('User not found');
    }

    const isValidPassword = await comparePassword(currentPassword, user.password || '');
    if (!isValidPassword) {
      throw new ValidationError('Current password is incorrect');
    }

    if (currentPassword === newPassword) {
      throw new ValidationError('New password must be different from current password');
    }

    const hashedPassword = await hashPassword(newPassword);
    await AuthModel.updatePassword(userId, hashedPassword);

    if (currentSessionId) {
      await userModel.clearSessionsExcept(userId, currentSessionId);
    } else {
      await userModel.clearSessions(userId);
    }

    if (cacheDelByPattern) {
      await cacheDelByPattern(`session:${userId}:*`);
    }
  };
};

export default setNewPasswordUsecase;
