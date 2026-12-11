import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const LOCAL_API_URL = 'http://localhost:4000/api/v1';
const LOCAL_CLIENT_PORTAL_URL = 'http://localhost:5174';
const RENDER_API_URL = 'https://nearbycaters.onrender.com/api/v1';
const RENDER_CLIENT_PORTAL_URL = 'https://nearbycaters-client.onrender.com';

const DEFAULT_API_URL = import.meta.env.PROD ? RENDER_API_URL : LOCAL_API_URL;
const DEFAULT_CLIENT_PORTAL_URL = import.meta.env.PROD ? RENDER_CLIENT_PORTAL_URL : LOCAL_CLIENT_PORTAL_URL;

function resolvePublicUrl(configured, fallback, { defaultPath = '' } = {}) {
  const value = typeof configured === 'string' ? configured.trim() : '';
  if (!value) return fallback;
  try {
    const parsed = new URL(value);
    const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (import.meta.env.PROD && (isLocalHost || parsed.protocol !== 'https:')) {
      return fallback;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath || defaultPath}`;
  } catch {
    return fallback;
  }
}

export const API_BASE_URL = resolvePublicUrl(import.meta.env.VITE_API_URL, DEFAULT_API_URL, { defaultPath: '/api/v1' });
export const CLIENT_PORTAL_URL = resolvePublicUrl(
  import.meta.env.VITE_CLIENT_PORTAL_URL,
  DEFAULT_CLIENT_PORTAL_URL
);

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token || localStorage.getItem('nearme_user_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && useAuthStore.getState().token) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

export default api;
