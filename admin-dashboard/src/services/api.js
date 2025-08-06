import axios from "axios";
import toast from "react-hot-toast";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Attach token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("admin_access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle global errors with toasts
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.data?.message) {
      toast.error(error.response.data.message);
    }
    return Promise.reject(error);
  }
);

export const adminAuthAPI = {
  login: (data) => api.post("/admin/auth/login", data),
  profile: () => api.get("/admin/auth/profile"),
  changePassword: (data) => api.post("/admin/auth/change-password", data),
};

export const adminAPI = {
  // Admin Users
  getAdmins: (params) => api.get("/admin/users", { params }),
  addAdmin: (data) => api.post("/admin/users", data),
  updateAdmin: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteAdmin: (id) => api.delete(`/admin/users/${id}`),

  // Customers
  getCustomers: (params) => api.get("/admin/customers", { params }),
  addCustomer: (data) => api.post("/admin/customers", data),
  updateCustomer: (id, data) => api.put(`/admin/customers/${id}`, data),
  deleteCustomer: (id) => api.delete(`/admin/customers/${id}`),

  // Chits
  getChits: (params) => api.get("/admin/chits", { params }),
  addChit: (data) => api.post("/admin/chits", data),
  updateChit: (id, data) => api.put(`/admin/chits/${id}`, data),
  deleteChit: (id) => api.delete(`/admin/chits/${id}`),

  // Auctions
  getAuctions: (params) => api.get("/admin/auctions", { params }),
  createAuction: (data) => api.post("/admin/auctions", data),
  updateAuction: (id, data) => api.put(`/admin/auctions/${id}`, data),
  startAuction: (id) => api.post(`/admin/auctions/${id}/start`),
  closeAuction: (id) => api.post(`/admin/auctions/${id}/close`),

  // EMIs
  getEmis: (params) => api.get("/admin/emis", { params }),
  markEmiPaid: (emiId) => api.post(`/admin/emis/${emiId}/mark-paid`),

  // Reports
  downloadReport: (type, params = {}) =>
    api.get(`/admin/reports/${type}`, { params, responseType: "blob" }),
};

export const notificationAPI = {
  getAll: () => api.get("/admin/notifications"),
  sendNotification: (data) => api.post("/admin/notifications", data),
  delete: (id) => api.delete(`/admin/notifications/${id}`),
};
