import { useAppSelector } from "@/store/hooks";
import { Navigate } from "react-router-dom";
import { AdminDashboard } from "./AdminDashboard";
import { UserDashboard } from "./UserDashboard";

export default function Dashboard() {
  const { user } = useAppSelector((s) => s.auth);
  if (user?.role === "client") return <Navigate to="/tickets" replace />;
  const isSuperAdmin = user?.role === "super_admin";
  return isSuperAdmin ? <AdminDashboard /> : <UserDashboard />;
}
