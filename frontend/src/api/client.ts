import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import { toast } from 'sonner';
import { authStore } from '../store/authStore';
import { normalizeApiError } from '../lib/apiErrors';
import { errorValidationStore } from '../store/errorValidationStore.ts';
import { ValidationTree } from '../interfaces/validation-tree.interface.ts';
import { applyAuthPayload } from '../lib/auth';
import { AuthResponse } from './types';

type ApiRequestConfig = InternalAxiosRequestConfig & {
  validationScope?: string;
  _retry?: boolean;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

const isSafeMethod = (method?: string) => {
  const m = method?.toUpperCase();
  return m === 'GET' || m === 'HEAD' || m === 'OPTIONS';
};

type ApiErrorPayload = {
  meta?: {
    validation?: unknown;
  };
};

const extractValidationTree = (error: AxiosError<ApiErrorPayload>): ValidationTree | null => {
  const validation = error.response?.data?.meta?.validation;
  if (!validation || typeof validation !== 'object' || Array.isArray(validation)) {
    return null;
  }
  return validation as ValidationTree;
};

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const scopedConfig = config as ApiRequestConfig;
  if (scopedConfig.validationScope) {
    errorValidationStore.getState().resetErrors(scopedConfig.validationScope);
  }

  if (!isSafeMethod(config.method)) {
    const csrfToken = Cookies.get('csrfToken');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: () => void;
  reject: (error: unknown) => void;
}> = [];

const flushQueueSuccess = () => {
  pendingQueue.forEach(({ resolve }) => resolve());
  pendingQueue = [];
};

const flushQueueError = (error: unknown) => {
  pendingQueue.forEach(({ reject }) => reject(error));
  pendingQueue = [];
};

const isAuthEndpoint = (url?: string) => {
  if (!url) return false;
  return (
    url.includes('auth/login') ||
    url.includes('auth/register') ||
    url.includes('auth/refresh') ||
    url === 'me' ||
    url.endsWith('/me')
  );
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as ApiRequestConfig | undefined;
    const scope = original?.validationScope;
    const validationTree = extractValidationTree(error as AxiosError<ApiErrorPayload>);
    if (scope) {
      errorValidationStore.getState().setErrors(scope, validationTree);
    }
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isAuthEndpoint(original.url)) {
      original._retry = true;

      if (isRefreshing) {
        await new Promise<void>((resolve, reject) => pendingQueue.push({ resolve, reject }));
        return api(original);
      }

      isRefreshing = true;
      try {
        const refreshResponse = await api.post('auth/refresh');
        const refreshed = refreshResponse.data as AuthResponse;
        if (refreshed?.data?.user) {
          applyAuthPayload(authStore.getState().setAuth, refreshed.data);
        }
        flushQueueSuccess();
        return api(original);
      } catch (refreshError) {
        const normalizedRefreshError = normalizeApiError(refreshError);
        flushQueueError(normalizedRefreshError);
        authStore.getState().clearAuth();
        return Promise.reject(normalizedRefreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (status && status >= 500) {
      toast.error('Помилка сервера. Спробуй пізніше.');
    } else if (!status) {
      toast.error('Помилка мережі. Спробуй пізніше.');
    }

    return Promise.reject(normalizeApiError(error));
  },
);

export { api };
