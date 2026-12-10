import axios, { isAxiosError, type InternalAxiosRequestConfig } from "axios";
import {
  clearAuth,
  getRefreshToken,
  getToken,
  persistTokens,
} from "./authUtils";
import { emitLogout } from "../utils/authEvents";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:5176/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach access token
api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

type RefreshOutcome =
  | { status: "ok"; token: string }
  | { status: "unauthorized" }
  | { status: "unavailable" };

let refreshPromise: Promise<RefreshOutcome> | null = null;

async function performRefresh(): Promise<RefreshOutcome> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return { status: "unauthorized" };
  }

  try {
    const response = await api.post("/auth/refresh", { refreshToken });

    const data = response.data?.data;
    if (!data?.token) {
      return { status: "unauthorized" };
    }

    // Rotate tokens: store new access + refresh
    persistTokens(data.token, data.refreshToken ?? "");

    return { status: "ok", token: data.token };
  } catch (error) {
    if (isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
      return { status: "unauthorized" };
    }
    // Network/timeout/5xx: do not log the user out.
    return { status: "unavailable" };
  }
}

function tryRefresh(): Promise<RefreshOutcome> {
  // Reuse in-flight refresh so parallel 401s don't each refresh.
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

function logoutAndReject(error: unknown) {
  clearAuth();
  emitLogout();
  return Promise.reject(error);
}

// Handle expired/invalid tokens with silent refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    const customConfig = config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    // No response or not a 401 -> let it bubble
    if (!response || response.status !== 401 || !customConfig) {
      return Promise.reject(error);
    }

    // Never try to refresh on the refresh/login endpoints themselves
    const url: string = customConfig.url ?? "";
    const isAuthFlow =
      url.includes("/auth/refresh") ||
      url.includes("/auth/login") ||
      url.includes("/auth/register");

    const alreadyRetried = customConfig._retry === true;
    const hasRefreshToken = Boolean(getRefreshToken());

    if (isAuthFlow || alreadyRetried || !hasRefreshToken) {
      // Confirmed auth failure (or no way to recover): log out.
      return logoutAndReject(error);
    }

    customConfig._retry = true;

    const refresh = await tryRefresh();

    if (refresh.status === "ok") {
      customConfig.headers.Authorization = `Bearer ${refresh.token}`;
      return api(customConfig);
    }

    if (refresh.status === "unauthorized") {
      return logoutAndReject(error);
    }

    // Refresh unavailable (network/timeout/5xx): keep session, do not loop.
    return Promise.reject(error);
  }
);

export default api;
