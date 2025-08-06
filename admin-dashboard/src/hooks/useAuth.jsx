import React, { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { adminAuthAPI } from "../services/api";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get token from localStorage
  const token = localStorage.getItem("admin_access_token");

  // Load user profile if token exists
  useEffect(() => {
    if (!token) {
      setUser(null);
      setRole(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    adminAuthAPI
      .profile()
      .then((res) => {
        setUser(res.data);
        setRole(res.data.role);
      })
      .catch(() => {
        // Invalid token or error, force logout
        localStorage.removeItem("admin_access_token");
        setUser(null);
        setRole(null);
        navigate("/login", { replace: true });
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, navigate]);

  // Login function
  const login = async (credentials) => {
    try {
      const response = await adminAuthAPI.login(credentials);
      const { accessToken, user: userProfile } = response.data;

      localStorage.setItem("admin_access_token", accessToken);
      setUser(userProfile);
      setRole(userProfile.role);
      toast.success("Login successful!");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
      throw error;
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem("admin_access_token");
    setUser(null);
    setRole(null);
    navigate("/login", { replace: true });
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout }}>
      {/* Optionally, add a loading spinner here */}
      {!loading && children}
    </AuthContext.Provider>
  );
}

// Custom hook for consuming AuthContext
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
