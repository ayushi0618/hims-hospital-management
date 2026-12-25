import axios from 'axios';

// In production set VITE_API_URL to the Render backend URL,
// e.g. https://hims-api.onrender.com/api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // Batch 2: JWT in httpOnly cookie
});

// One-time upgrade: pre-Batch-2 localStorage token sent once as Bearer
// (server /me sets the cookie), then purged.
api.interceptors.request.use((config) => {
  const legacy = localStorage.getItem('hims_token');
  if (legacy) {
    config.headers.Authorization = `Bearer ${legacy}`;
    localStorage.removeItem('hims_token');
  }
  return config;
});

// If the token expires, clear it and bounce back to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('hims_token');
      localStorage.removeItem('hims_user');
      window.dispatchEvent(new Event('hims-logout'));
    }
    return Promise.reject(error);
  }
);

// Friendly error message from the API, or a fallback.
export function apiError(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || fallback;
}

export default api;
