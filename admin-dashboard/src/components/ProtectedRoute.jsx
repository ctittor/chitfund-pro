import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function ProtectedRoute({ children, allowed }) {
  const { user, role } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (allowed && !allowed.includes(role)) return <Navigate to="/not-found" />;
  return children;
}
