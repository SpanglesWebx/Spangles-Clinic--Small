import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useRole } from "./RoleContext";

export default function ProtectedRoute({ allowedRoles }) {
  const { hasRole } = useRole();

  if (!hasRole(allowedRoles)) {
    // Redirect to dashboard or a not-authorized page
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
