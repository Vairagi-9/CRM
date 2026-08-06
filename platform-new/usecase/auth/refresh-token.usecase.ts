const refreshTokenUsecase = ({ AuthModel, userModel, verifyRefreshToken, generateTokens, verifyAccessToken, AuthenticationError, redis }: any) => {
  return async ({ refreshToken }: any): Promise<any> => {
    const { userId, sessionId } = await verifyRefreshToken(refreshToken);

    const user = await AuthModel.findById(userId);
    if (!user) {
      throw new AuthenticationError('User not found');
    }

    if (!user.isActive) {
      throw new AuthenticationError('Account is deactivated');
    }

    if (!user.id || !user.email || !user.roleName) {
      throw new AuthenticationError('Invalid user data');
    }

    const authUser = await userModel.findForAuth(user.id);
    if (!authUser) {
      throw new AuthenticationError('User not found');
    }

    const permissions = authUser.permissions || [];

    // Remove old Redis session so refresh tokens are single-use.
    await redis.del(`session:${user.id}:${sessionId}`);

    const tokens = await generateTokens({
      userId: user.id,
      email: user.email,
      role: authUser.role,
      permissions,
    });

    try {
      await userModel.removeSession(user.id, sessionId);

      const payload = verifyAccessToken(tokens.accessToken);
      if (payload?.sessionId) {
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        await userModel.addSession(user.id, {
          session_id: payload.sessionId,
          expires_at: expiresAt,
          created_at: new Date().toISOString(),
        });
      }
    } catch {
      // ignore session persistence errors for refresh
    }

    return tokens;
  };
};

export default refreshTokenUsecase;
