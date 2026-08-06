const resetPasswordUsecase = ({ AuthModel, userModel, hashPassword, validatePasswordStrength, redis, cacheDelByPattern, ValidationError, NotFoundError }: any) => {
  const MAX_RESET_ATTEMPTS = 5;

  const handleFailedAttempt = async (user: any, redisKey: string, message: string) => {
    const attempts = await AuthModel.incrementResetPasswordAttempts(user.id);
    if (attempts >= MAX_RESET_ATTEMPTS) {
      await AuthModel.clearResetToken(user.id, user.email);
      await redis.del(redisKey);
      throw new ValidationError('Too many failed attempts. Please request a new reset link');
    }
    throw new ValidationError(message);
  };

  return async ({ token, newPassword }: any): Promise<void> => {
    validatePasswordStrength(newPassword);

    const redisKey = `reset:${token}`;
    const tokenDataStr = await redis.get(redisKey);
    if (!tokenDataStr) {
      throw new ValidationError('Invalid or expired reset token');
    }

    const tokenData = JSON.parse(tokenDataStr);
    if (new Date() > new Date(tokenData.expiresAt)) {
      await redis.del(redisKey);
      throw new ValidationError('Reset token has expired');
    }

    const user = await AuthModel.findById(tokenData.userId);
    if (!user || !user.id) {
      throw new NotFoundError('User');
    }

    if ((user.resetPasswordAttempts || 0) >= MAX_RESET_ATTEMPTS) {
      await AuthModel.clearResetToken(user.id, user.email);
      await redis.del(redisKey);
      throw new ValidationError('Too many failed attempts. Please request a new reset link');
    }

    if (user.resetPasswordToken !== token) {
      await handleFailedAttempt(user, redisKey, 'Invalid reset token');
    }

    if (!user.resetPasswordTokenExpiry || new Date() > new Date(user.resetPasswordTokenExpiry)) {
      await handleFailedAttempt(user, redisKey, 'Reset token has expired');
    }

    const hashedPassword = await hashPassword(newPassword);
    await AuthModel.updatePassword(user.id, hashedPassword);

    await userModel.clearSessions(user.id);
    if (cacheDelByPattern) {
      await cacheDelByPattern(`session:${user.id}:*`);
    }

    await redis.del(redisKey);
  };
};

export default resetPasswordUsecase;
