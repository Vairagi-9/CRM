import React from "react";
import { matchPath, Navigate, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";

interface PrivateRouteProps {
  children: React.ReactNode;
  permissionsRequired?: string[];
  rolesRequired?: string[];
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({
  children,
  permissionsRequired = [],
  rolesRequired = [],
}) => {
  const { token, permissions, user } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // super_admin bypasses all permission and role checks
  const isSuperAdmin = user?.role === "super_admin" || permissions?.includes("*");
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  if (rolesRequired.length > 0) {
    if (!user?.role || !rolesRequired.includes(user.role)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  if (permissionsRequired.length > 0) {
    const hasPermission = permissions
      ? permissionsRequired.some((perm) => permissions.includes(perm))
      : false;
    const userProfileMatch = matchPath("/user/:userId", location.pathname);
    const isOwnLegacyUserProfile =
      userProfileMatch?.params.userId && userProfileMatch.params.userId === user?.id;
    if (!hasPermission) {
      if (isOwnLegacyUserProfile) {
        return <>{children}</>;
      }
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

export default PrivateRoute;
