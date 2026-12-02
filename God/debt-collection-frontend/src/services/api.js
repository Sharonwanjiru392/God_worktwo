import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/+$/, ''),
});

// Automatically attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Let the browser set the correct multipart boundary for file uploads.
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else if (
    config.data &&
    typeof config.data === 'object' &&
    !(config.data instanceof Blob)
  ) {
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

// Handle 401 (unauthorized) globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !['MFA_REQUIRED','INVALID_MFA_CODE'].includes(error.response?.data?.code)) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    if (error.response?.data?.code === 'MFA_SESSION_EXPIRED') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
