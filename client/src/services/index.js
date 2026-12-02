import api from '../utils/api.js';

export const authService = {
  register: (payload) => api.post('/auth/register', payload, { skipAuthRedirect: true }),
  login: (payload) => api.post('/auth/login', payload, { skipAuthRedirect: true }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  checkEmail: (email) => api.get('/auth/check-email', { params: { email } }),
};

export const userService = {
  me: () => api.get('/users/me'),
  updateMe: (payload) => api.put('/users/me', payload),
  changePassword: (payload) => api.put('/users/me/password', payload),
  list: (params) => api.get('/users', { params }),
  get: (id) => api.get(`/users/${id}`),
  update: (id, payload) => api.put(`/users/${id}`, payload),
  remove: (id) => api.delete(`/users/${id}`),
};

export const bookService = {
  list: (params) => api.get('/books', { params }),
  get: (id) => api.get(`/books/${id}`),
  create: (payload) => api.post('/books', payload),
  update: (id, payload) => api.put(`/books/${id}`, payload),
  remove: (id) => api.delete(`/books/${id}`),
  loans: (id, params) => api.get(`/books/${id}/loans`, { params }),
};

export const categoryService = {
  list: () => api.get('/categories'),
  get: (id) => api.get(`/categories/${id}`),
  create: (payload) => api.post('/categories', payload),
  update: (id, payload) => api.put(`/categories/${id}`, payload),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const loanService = {
  list: (params) => api.get('/loans', { params }),
  get: (id) => api.get(`/loans/${id}`),
  borrow: (payload) => api.post('/loans', payload),
  return: (id, payload = {}) => api.patch(`/loans/${id}/return`, payload),
  renew: (id) => api.patch(`/loans/${id}/renew`),
};

export const dashboardService = { get: () => api.get('/dashboard') };

export const settingsService = {
  get: () => api.get('/settings'),
  update: (payload) => api.put('/settings', payload),
};

export const notificationService = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export const activityService = { list: (params) => api.get('/activity', { params }) };
export const catalogService = { highlights: () => api.get('/catalog/highlights') };
