import React from "react";
import { Navigate } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";

interface OpenRouteProps {
  children: React.ReactNode;
  allowAuthenticated?: boolean;
}

const OpenRoute: React.FC<OpenRouteProps> = ({
  children,
  allowAuthenticated = false,
}) => {
  const { token } = useAppSelector((state) => state.auth);

  if (token && !allowAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
};

export default OpenRoute;
