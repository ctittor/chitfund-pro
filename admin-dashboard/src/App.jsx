import React from "react";
import { Routes, Route } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import CustomersPage from "./pages/CustomersPage";
import ChitsPage from "./pages/ChitsPage";
import AuctionsPage from "./pages/AuctionsPage";
import EmisPage from "./pages/EmisPage";
import ReportsPage from "./pages/ReportsPage";
import ProfilePage from "./pages/ProfilePage";
import NotFoundPage from "./pages/NotFoundPage";
import AdminUserManagementPage from "./pages/AdminUserManagementPage";
import NotificationsManagementPage from "./pages/NotificationsManagementPage";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./hooks/useAuth";

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/*"
        element={user ? (
          <Layout>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route
                path="/customers"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN", "ADMIN"]}>
                    <CustomersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/chits"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN", "ADMIN"]}>
                    <ChitsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/auctions"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN", "ADMIN"]}>
                    <AuctionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/emis"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN", "ADMIN"]}>
                    <EmisPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN"]}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile" element={<ProfilePage />} />
              <Route
                path="/admins"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN"]}>
                    <AdminUserManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute allowed={["SUPER_ADMIN"]}>
                    <NotificationsManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        ) : (
          <LoginPage />
        )}
      />
    </Routes>
  );
}
