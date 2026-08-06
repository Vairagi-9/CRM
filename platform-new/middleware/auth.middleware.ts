const authenticateMiddleware = ({ verifyAccessToken, userModel, AuthenticationError, AuthorizationError, NotFoundError, logger }: any) => {

  const getCookie = (cookieHeader: string, name: string): string | null => {
    if (!cookieHeader) return null;
    for (const cookie of cookieHeader.split(';')) {
      const [key, value] = cookie.trim().split('=');
      if (key === name) return decodeURIComponent(value ?? '');
    }
    return null;
  };

  const authenticate = async (req: any, res: any, next: any): Promise<void> => {
    try {
      let token: string | undefined;
      const authHeader = req.headers.authorization;

      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      } else if (req.headers.cookie) {
        token = getCookie(req.headers.cookie, 'accessToken') ?? undefined;
      }

      if (!token) {
        return next(new AuthenticationError('Please login to access the resource'));
      }

      const decoded = verifyAccessToken(token);
      if (!decoded?.userId || !decoded?.sessionId) {
        return next(new AuthenticationError('Please login to access the resource'));
      }

      const { userId, sessionId } = decoded;

      const user = await userModel.findForAuth(userId);
      if (!user) {
        // Stale token or deleted user should be treated as unauthenticated
        return next(new AuthenticationError('Please login to access the resource'));
      }

      if (!user.is_active) {
        return next(new AuthorizationError('Your account has been deactivated'));
      }

      const session = user.sessions.find((s: any) => s.session_id === sessionId);
      if (!session) {
        return next(new AuthenticationError('Session not found or expired'));
      }

      if (new Date(session.expires_at) < new Date()) {
        return next(new AuthenticationError('Session has expired, please login again'));
      }

      req.currentUser = {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        full_name: user.full_name,
        department: user.department,
        manager_id: user.manager_id ?? null,
        role: user.role,
        permissions: user.permissions,
        current_session_id: sessionId,
      };

      logger.info('User authenticated', { userId: user.id, role: user.role, requestId: res.locals.requestId });
      next();
    } catch (error) {
      next(error);
    }
  };

  const optionalAuthenticate = async (req: any, res: any, next: any): Promise<void> => {
    try {
      let token: string | undefined;
      const authHeader = req.headers.authorization;

      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      } else if (req.headers.cookie) {
        token = getCookie(req.headers.cookie, 'accessToken') ?? undefined;
      }

      if (token) {
        const decoded = verifyAccessToken(token);
        if (decoded?.userId && decoded?.sessionId) {
          const user = await userModel.findForAuth(decoded.userId);
          if (user?.is_active) {
            const session = user.sessions.find((s: any) => s.session_id === decoded.sessionId);
            if (session && new Date(session.expires_at) >= new Date()) {
              req.currentUser = {
                id: user.id,
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
                full_name: user.full_name,
                department: user.department,
                manager_id: user.manager_id ?? null,
                role: user.role,
                permissions: user.permissions,
                current_session_id: decoded.sessionId,
              };
            }
          }
        }
      }
    } catch {
      // silently ignore for optional auth
    }
    next();
  };

  return { authenticate, optionalAuthenticate };
};

export default authenticateMiddleware;
