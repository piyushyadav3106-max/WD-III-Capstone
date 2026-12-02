import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({ baseURL, timeout: 15000 });

api.interceptors.request.use((config) => {
  let token = null;
  try { token = localStorage.getItem('libratrack-token'); } catch { /* storage may be unavailable */ }
  config._libraAuthenticated = Boolean(token);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;
    const normalized = {
      status,
      message: payload?.message || (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the server. Check your connection and try again.'
        : 'Something went wrong. Please try again.'),
      errors: payload?.errors || [],
    };
    // Only an authenticated request failing with 401 means the session ended.
    // A failed login is a public request and must not sign out an existing user.
    if (status === 401 && !error.config?.skipAuthRedirect && error.config?._libraAuthenticated) {
      try {
        localStorage.removeItem('libratrack-token');
        localStorage.removeItem('libratrack-user');
      } catch { /* storage may be unavailable */ }
      window.dispatchEvent(new CustomEvent('libratrack:session-expired', { detail: normalized.message }));
    }
    return Promise.reject(normalized);
  },
);

export default api;
