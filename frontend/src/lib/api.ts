import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorBody, ApiResponse, LoginResult, PaginationMeta } from '@/types';
import { getAccessToken, getRefreshToken, useAuthStore } from '@/stores/auth-store';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Array<{ field: string; message: string }>;

  constructor(message: string, status = 500, fieldErrors?: Array<{ field: string; message: string }>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshing) return refreshing;

  refreshing = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;
    try {
      const res = await axios.post<ApiResponse<LoginResult>>(`${API_BASE_URL}/auth/refresh`, {
        refreshToken
      });
      const { accessToken, refreshToken: nextRefresh, user } = res.data.data;
      useAuthStore.getState().setSession({ user, accessToken, refreshToken: nextRefresh });
      return accessToken;
    } catch {
      useAuthStore.getState().clear();
      return null;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    const isAuthEndpoint =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/refresh') ||
      original?.url?.includes('/auth/logout');

    if (error.response?.status === 401 && original && !original._retried && !isAuthEndpoint) {
      original._retried = true;
      const token = await refreshAccessToken();
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }

    const body = error.response?.data;
    const message = body?.message ?? error.message ?? 'Request failed';
    throw new ApiError(message, error.response?.status ?? 0, body?.errors);
  }
);

export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await api.get<ApiResponse<T>>(url, { params });
  return res.data.data;
}

export async function getList<T>(
  url: string,
  params?: Record<string, unknown>
): Promise<{ items: T[]; meta?: PaginationMeta }> {
  const res = await api.get<ApiResponse<T[]>>(url, { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function post<T>(url: string, data?: unknown): Promise<T> {
  const res = await api.post<ApiResponse<T>>(url, data);
  return res.data.data;
}

export async function put<T>(url: string, data?: unknown): Promise<T> {
  const res = await api.put<ApiResponse<T>>(url, data);
  return res.data.data;
}

export async function patch<T>(url: string, data?: unknown): Promise<T> {
  const res = await api.patch<ApiResponse<T>>(url, data);
  return res.data.data;
}

export async function del<T>(url: string, data?: unknown): Promise<T> {
  const res = await api.delete<ApiResponse<T>>(url, { data });
  return res.data.data;
}
