import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const LOCAL_API_URL = 'http://localhost:4000/api/v1';
const RENDER_API_URL = 'https://nearbycaters.onrender.com/api/v1';
const DEFAULT_API_URL = import.meta.env.PROD ? RENDER_API_URL : LOCAL_API_URL;

function resolveApiBaseUrl(configured = import.meta.env.VITE_API_URL) {
  const value = typeof configured === 'string' ? configured.trim() : '';
  if (!value) return DEFAULT_API_URL;
  try {
    const parsed = new URL(value);
    const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (import.meta.env.PROD && (isLocalHost || parsed.protocol !== 'https:')) {
      return RENDER_API_URL;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath || '/api/v1'}`;
  } catch {
    return DEFAULT_API_URL;
  }
}

export const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token || localStorage.getItem('nearme_client_token');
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
