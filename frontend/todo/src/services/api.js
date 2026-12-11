import axios from 'axios';

const DEFAULT_LOCAL_API = 'http://localhost:5000/api';
const DEFAULT_PROD_API = 'https://ai-bus-customer-support.onrender.com/api';

const normalizeApiUrl = (rawUrl) => {
  const isLocalHost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  const fallback = isLocalHost ? DEFAULT_LOCAL_API : DEFAULT_PROD_API;
  const base = (rawUrl || fallback).trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
};

const API_BASE_URL = normalizeApiUrl(process.env.REACT_APP_API_URL);

const TOKEN_KEY = 'buscare_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/register', '/'].includes(currentPath)) {
        localStorage.removeItem(TOKEN_KEY);
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    const isHosted =
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (isHosted && API_BASE_URL.includes('localhost')) {
      return 'API URL is still pointing to localhost. Set REACT_APP_API_URL in Vercel and redeploy.';
    }
    return `Unable to reach backend API (${API_BASE_URL}). Verify Render service status and CORS FRONTEND_URL.`;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};

export { TOKEN_KEY };
export default api;
