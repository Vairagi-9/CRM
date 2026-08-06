const authorizationMiddleware = ({ AuthorizationError }: any) => {

  // checks ALL required permissions (string or string[])
  const isAuthorized = (requiredPermissions: string | string[]) =>
    async (req: any, res: any, next: any): Promise<void> => {
      try {
        if (!req.currentUser) {
          return next(new AuthorizationError('Please login to access the resource'));
        }

        const { permissions, role } = req.currentUser;

        if (role === 'super_admin' || permissions.includes('*')) {
          return next();
        }

        const permissionsToCheck = Array.isArray(requiredPermissions)
          ? requiredPermissions
          : [requiredPermissions];

        const hasAll = permissionsToCheck.every((p) => permissions.includes(p));

        if (!hasAll) {
          return next(new AuthorizationError('You are not authorized to access this resource'));
        }

        next();
      } catch (error) {
        next(error);
      }
    };

  // checks if user has ANY ONE of the required permissions
  const isAuthorizedAny = (requiredPermissions: string[]) =>
    async (req: any, res: any, next: any): Promise<void> => {
      try {
        if (!req.currentUser) {
          return next(new AuthorizationError('Please login to access the resource'));
        }

        const { permissions, role } = req.currentUser;

        if (role === 'super_admin' || permissions.includes('*')) {
          return next();
        }

        const hasAny = requiredPermissions.some((p) => permissions.includes(p));

        if (!hasAny) {
          return next(new AuthorizationError('You are not authorized to access this resource'));
        }

        next();
      } catch (error) {
        next(error);
      }
    };

  // checks if the requesting user owns the resource
  const isResourceOwner = (resourceUserIdField: string = 'userId') =>
    async (req: any, res: any, next: any): Promise<void> => {
      try {
        if (!req.currentUser) {
          return next(new AuthorizationError('Please login to access the resource'));
        }

        const { role, id } = req.currentUser;

        if (role === 'super_admin' || role === 'admin') return next();

        const resourceUserId =
          req.params[resourceUserIdField] || req.body[resourceUserIdField];

        if (resourceUserId !== id) {
          return next(new AuthorizationError('You do not have permission to access this resource'));
        }

        next();
      } catch (error) {
        next(error);
      }
    };

  return { isAuthorized, isAuthorizedAny, isResourceOwner };
};

export default authorizationMiddleware;
