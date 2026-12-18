import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import i18n, { currentLanguage } from "../i18n";
import { useAuth } from "../store/auth";

/**
 * One axios instance for the whole app (the API service layer).
 *
 * Request interceptor: adds "Authorization: Bearer <access>" when the user is logged in.
 * Response interceptor: on 401 it refreshes the access token once with the refresh token
 * and repeats the original request. Parallel 401s share one refresh call.
 * If the refresh token is also expired, the user is logged out and the request is sent
 * once more without a token: public pages still load, private ones answer 401.
 */
export const api = axios.create({ baseURL: "/api/v1", timeout: 15000 });

api.interceptors.request.use((config) => {
  // Django's LocaleMiddleware reads this and answers with translated error messages.
  config.headers["Accept-Language"] = currentLanguage();
  const { access } = useAuth.getState();
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const { refresh, setTokens } = useAuth.getState();
  if (!refresh) throw new Error("No refresh token");
  // A plain axios call: it must not go through our own interceptors.
  const { data } = await axios.post<{ access: string }>("/api/v1/auth/token/refresh/", {
    refresh,
  });
  setTokens({ access: data.access, refresh });
  return data.access;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthCall = original?.url?.startsWith("/auth/");
    if (error.response?.status !== 401 || !original || original._retried || isAuthCall) {
      return Promise.reject(error);
    }
    original._retried = true;
    try {
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null;
      });
      const access = await refreshing;
      original.headers.Authorization = `Bearer ${access}`;
      return api(original);
    } catch {
      useAuth.getState().logout();
      delete original.headers.Authorization;
      return api(original);
    }
  },
);

/**
 * Human-readable message from a DRF error response: every error of every field,
 * one per line, with the field's translated name ("Email: ...").
 */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return i18n.t("common.offline");
    const data = error.response.data as Record<string, unknown> | undefined;
    if (data && typeof data === "object") {
      if (typeof data.detail === "string") return data.detail;
      const lines = Object.entries(data).flatMap(([field, value]) => {
        const texts = Array.isArray(value) ? value.map(String) : [String(value)];
        const label = i18n.t(`fields.${field}`, { defaultValue: "" });
        return texts.map((text) => (label ? `${label}: ${text}` : text));
      });
      if (lines.length) return lines.join("\n");
    }
    return i18n.t("common.error", { status: error.response.status });
  }
  return error instanceof Error ? error.message : i18n.t("common.unknownError");
}
