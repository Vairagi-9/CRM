const loginUsecase = ({ AuthModel, userModel, comparePassword, generateTokens, verifyAccessToken, AuthenticationError, logger, redis }: any) => {
  return async (credentials: any, meta: any = {}) => {
    const { email, password } = credentials;

    const attemptsKey = `login_attempts:${String(email).toLowerCase()}`;
    const attempts = await redis.get(attemptsKey);
    if (attempts && parseInt(attempts) >= 5) {
      const ttl = await redis.ttl(attemptsKey);
      throw new AuthenticationError(`Too many failed attempts. Try again in ${Math.ceil(ttl / 60)} minutes`);
    }

    const user = await AuthModel.findByEmail(email);
    if (!user) {
      await redis.incr(attemptsKey);
      await redis.expire(attemptsKey, 15 * 60);
      throw new AuthenticationError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new AuthenticationError('Account is deactivated. Contact administrator.');
    }

    const isValidPassword = await comparePassword(password, user.password || '');
    if (!isValidPassword) {
      await redis.incr(attemptsKey);
      await redis.expire(attemptsKey, 15 * 60);
      throw new AuthenticationError('Invalid email or password');
    }

    await redis.del(attemptsKey);

    const authUser = await userModel.findForAuth(user.id);
    if (!authUser) {
      throw new AuthenticationError('User not found');
    }

    const permissions = authUser.permissions || [];

    const tokens = await generateTokens({
      userId: user.id,
      email: user.email,
      role: authUser.role,
    });

    // capture session id and persist to db (for auth middleware)
    try {
      const payload = verifyAccessToken(tokens.accessToken);
      if (payload?.sessionId) {
        
        await userModel.removeExpiredSessions(user.id);

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        await userModel.addSession(user.id, {
          session_id: payload.sessionId,
          expires_at: expiresAt,
          ip_address: meta.ipAddress,
          user_agent: meta.userAgent,
          created_at: new Date().toISOString(),
        });
      }
    } catch (error) {
      logger.warn('Failed to persist session after login', { userId: user.id, error: error instanceof Error ? error.message : 'Unknown error' });
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName || `${user.firstName} ${user.lastName}`,
        department: authUser.department ?? null,
        role: authUser.role,
        permissions,
      },
      tokens,
    };
  };
};

export default loginUsecase;
