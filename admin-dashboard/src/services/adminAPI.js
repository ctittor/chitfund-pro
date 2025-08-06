import { api } from './api';

// Admin Users
export const adminAPI = {
  getAdmins: () => api.get('/admin/users'),
  addAdmin: (data) => api.post('/admin/users', data),
  updateAdmin: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteAdmin: (id) => api.delete(`/admin/users/${id}`),

  // Customers
  getCustomers: () => api.get('/admin/customers'),
  addCustomer: (data) => api.post('/admin/customers', data),
  updateCustomer: (id, data) => api.put(`/admin/customers/${id}`, data),
  deleteCustomer: (id) => api.delete(`/admin/customers/${id}`),

  // Chits
  getChits: () => api.get('/admin/chits'),
  addChit: (data) => api.post('/admin/chits', data),
  updateChit: (id, data) => api.put(`/admin/chits/${id}`, data),
  deleteChit: (id) => api.delete(`/admin/chits/${id}`),

  // Auctions
  getAuctions: () => api.get('/admin/auctions'),
  startAuction: (id) => api.post(`/admin/auctions/${id}/start`),
  closeAuction: (id) => api.post(`/admin/auctions/${id}/close`),

  // EMIs
  getEmis: () => api.get('/admin/emis'),

  // Reports
  downloadReport: (type) => api.get(`/admin/reports/${type}`, { responseType: 'blob' }),
};
