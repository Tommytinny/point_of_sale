import { Navigate, useLocation } from "react-router-dom";
import { useAuth, type Role } from "@/lib/auth";

export function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: React.ReactNode;
}) {
  const user = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!roles.includes(user.role)) {
    const fallback = user.role === "admin" ? "/" : "/pos";
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
