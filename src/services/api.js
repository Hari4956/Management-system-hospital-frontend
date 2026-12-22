import axios from 'axios';
import { authStorage } from '@/utils/localStorageHelper';

/**
 * Shared axios instance.
 *
 * Response contract:
 *  - Successful responses resolve to `response.data` (the server envelope,
 *    e.g. `{ success, message, data }`).
 *  - For requests made with `responseType: 'blob'` the resolved value is the
 *    Blob itself (still `response.data`), NOT an envelope.
 *  - Errors are rejected unchanged (axios error). No global toast is shown;
 *    callers are responsible for surfacing errors (see utils/apiHelper
 *    getErrorMessage).
 *
 * Auth:
 *  - The Bearer token is read via authStorage (handles JSON-encoded values).
 *  - On a 401 from a non-auth endpoint a single refresh is attempted via
 *    POST /auth/refresh-token; concurrent 401s wait for the same refresh.
 *    If refresh fails the session is cleared (storage + Redux, through the
 *    handler registered with setSessionExpiredHandler) and the browser is
 *    redirected to /login.
 */
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let sessionExpiredHandler = null;
/** Registered by the store to clear Redux auth state without a circular import. */
export const setSessionExpiredHandler = (handler) => {
  sessionExpiredHandler = handler;
};

const AUTH_ENDPOINTS = ['/auth/login', '/auth/refresh-token', '/auth/logout'];
const isAuthEndpoint = (url = '') => AUTH_ENDPOINTS.some((p) => url.includes(p));

let redirectingToLogin = false;
const expireSession = () => {
  authStorage.clear();
  if (sessionExpiredHandler) {
    try {
      sessionExpiredHandler();
    } catch (e) {
      console.warn('[API] session expired handler failed', e);
    }
  }
  if (typeof window !== 'undefined' && !redirectingToLogin && !window.location.pathname.startsWith('/login')) {
    redirectingToLogin = true;
    window.location.assign('/login');
  }
};

let refreshPromise = null;
const refreshAccessToken = () => {
  if (!refreshPromise) {
    const refreshToken = authStorage.getRefreshToken();
    refreshPromise = (refreshToken
      ? axios.post(`${API.defaults.baseURL}/auth/refresh-token`, { refreshToken }, { timeout: 15000 })
      : Promise.reject(new Error('No refresh token'))
    )
      .then((res) => {
        const newToken = res?.data?.data?.token;
        if (!newToken) throw new Error('Refresh failed');
        authStorage.setToken(newToken);
        return newToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

// Request Interceptor
API.interceptors.request.use(
  (config) => {
    const token = authStorage.getToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
API.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isAuthEndpoint(original.url)) {
      original._retry = true;
      try {
        const newToken = await refreshAccessToken();
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return API(original);
      } catch {
        expireSession();
        return Promise.reject(error);
      }
    }

    if (status === 401 && original && original._retry && !isAuthEndpoint(original.url)) {
      // Retried request still unauthorized -> session is not valid
      expireSession();
    }

    // Blob error bodies: decode JSON message so getErrorMessage works
    if (error.response?.data instanceof Blob && error.response.data.type?.includes('json')) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      } catch {
        /* ignore */
      }
    }

    return Promise.reject(error);
  }
);

export default API;
