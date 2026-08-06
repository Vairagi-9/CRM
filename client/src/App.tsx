import React, { useEffect, Suspense, lazy } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { routesConfig, type RouteConfig } from "@/routes/routesConfig";
import OpenRoute from "./components/core/auth/OpenRoute";
import PrivateRoute from "./components/core/auth/PrivateRoute";
import { useGetMyProfileQuery } from "@/services/operations/authAPI";
import AppLoadingScreen from "./components/common/AppLoadingScreen";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { setAuth } from "@/store/authSlice";
import { getErrorMessage } from "@/services/api";
import { initNotifications, fetchNotificationsAPI, stopNotifications } from "@/services/notification";
import NotFound from "@/pages/NotFound";

const HomeLayout = lazy(() => import("@/layout/HomeLayout"));
const DashboardLayout = lazy(() => import("@/layout/DashboardLayout"));

const App: React.FC = () => {
  const { theme, token, user, permissions } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const { data: profileData, isLoading: isProfileLoading, isError: isProfileError, error: profileError } = useGetMyProfileQuery();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.classList.toggle("dark", prefersDark);
    } else {
      root.classList.toggle("dark", theme === "dark");
    }
  }, [theme]);

  useEffect(() => {
    if (profileData?.data && token) {
      const u = profileData.data;
      const mappedUser = {
        id: u.id,
        firstName: u.firstName ?? "",
        lastName: u.lastName ?? "",
        fullName: u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email,
        email: u.email,
        role: u.roleName ?? "",
        permissions: u.permissions ?? [],
        department: u.department ?? "",
        avatarUrl: u.avatarUrl
      };
      const nextPermissions = u.permissions ?? [];
      const shouldSyncAuth =
        !user ||
        permissions === null ||
        user.id !== mappedUser.id ||
        user.role !== mappedUser.role ||
        user.avatarUrl !== mappedUser.avatarUrl ||
        JSON.stringify(permissions) !== JSON.stringify(nextPermissions);

      if (shouldSyncAuth) {
        dispatch(setAuth({ user: mappedUser, permissions: nextPermissions }));
      }
    }
  }, [profileData, token, user, permissions, dispatch]);

  useEffect(() => {
    if (!token || !user) {
      stopNotifications();
      return;
    }

    void initNotifications();
    void fetchNotificationsAPI(1, 10);
  }, [token, user]);

  if (token && (!user || permissions === null)) {
    if (isProfileLoading) {
      return <AppLoadingScreen />;
    }
    if (isProfileError) {
      const errorMessage = getErrorMessage(profileError);
      return <AppLoadingScreen error={errorMessage} />;
    }
  }

  const renderRoutes = (routes: RouteConfig[]) => {
    return routes.map((route) => {
      if (route.isNeutral) {
        return (
          <Route
            key={route.path}
            path={route.path}
            element={
              typeof route.element !== "string" ? <route.element /> : null
            }
          />
        );
      }

      if (route.children) {
        return (
          <Route
            key={route.path}
            path={route.path}
            element={
              route.isPublic ? (
                <OpenRoute>
                  {typeof route.element === "string" ? (
                    route.element === "HomeLayout" ? (
                      <HomeLayout />
                    ) : (
                      <DashboardLayout />
                    )
                  ) : (
                    <route.element />
                  )}
                </OpenRoute>
              ) : (
                 <PrivateRoute
                  permissionsRequired={route.permissionsRequired || []}
                  rolesRequired={route.rolesRequired || []}
                >
                  {typeof route.element === "string" ? (
                    route.element === "HomeLayout" ? (
                      <HomeLayout />
                    ) : (
                      <DashboardLayout />
                    )
                  ) : (
                    <route.element />
                  )}
                </PrivateRoute>
              )
            }
          >
            {renderRoutes(route.children)}
          </Route>
        );
      }

      return (
        <Route
          key={route.path}
          path={route.path}
          element={
            route.isPublic ? (
              <OpenRoute>
                {typeof route.element !== "string" ? <route.element /> : null}
              </OpenRoute>
            ) : (
              <PrivateRoute
                permissionsRequired={route.permissionsRequired || []}
                rolesRequired={route.rolesRequired || []}
              >
                {typeof route.element !== "string" ? <route.element /> : null}
              </PrivateRoute>
            )
          }
        />
      );
    });
  };

  return (
    <div className="w-full h-full min-h-dvh text-sm font-geist">
      <Suspense fallback={<AppLoadingScreen />}>
        <Routes>
          <Route
            path="/auth"
            element={
              <OpenRoute>
                <Navigate to="/login" replace />
              </OpenRoute>
            }
          />
          {renderRoutes(routesConfig)}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
};

export default App;
