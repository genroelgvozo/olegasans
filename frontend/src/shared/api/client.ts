import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  paramsSerializer: { indexes: null },
});

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

let refreshInFlight: Promise<void> | null = null;

async function refreshTokens(): Promise<void> {
  if (!refreshInFlight) {
    refreshInFlight = axios
      .post('/api/auth/refresh', null, { withCredentials: true })
      .then(() => undefined)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    const url = original.url ?? '';
    if (url.startsWith('/auth/refresh') || url.startsWith('/auth/login')) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      await refreshTokens();
    } catch {
      onUnauthorized?.();
      return Promise.reject(error);
    }
    return api(original);
  },
);

export default api;
