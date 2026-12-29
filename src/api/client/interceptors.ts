import axios, {
  AxiosError,
  AxiosHeaders,
  InternalAxiosRequestConfig,
  isAxiosError,
} from "axios";

import { apiClient, chatbotClient } from "./client";
import { blockDuringMaintenance, isBlockedByMaintenance } from "./maintenanceGuard";
import { refreshAccessToken } from "./refreshToken";
import { isPublicAuthEndpoint } from "./apiConfig";
import { getAccessToken } from "./tokenManager";
import { beginApiLog, logApiError, logApiResponse } from "@/utils/logger";
import { useAuthStore } from "@/store/authStore";
import { useMaintenanceStore } from "@/store/maintenanceStore";

declare module "axios" {
  export interface AxiosRequestConfig {
    _retry?: boolean;
  }
}

const getRequestPath = (url?: string): string => {
  if (!url) {
    return "";
  }

  try {
    const parsedUrl = new URL(url, apiClient.defaults.baseURL);

    return parsedUrl.pathname.replace(/\/+$/, "");
  } catch {
    return (url.split("?")[0] ?? "").replace(/\/+$/, "");
  }
};
const isPublicRequest = (url?: string): boolean => {
  const path = getRequestPath(url);

  return isPublicAuthEndpoint(path);
};

/**
 * REQUEST INTERCEPTOR
 *
 * Adds the access token to protected API requests.
 */
const requestInterceptor = async (
  config: InternalAxiosRequestConfig,
): Promise<InternalAxiosRequestConfig> => {
  blockDuringMaintenance(config);
  beginApiLog(config);

  // Public authentication endpoints do not need a token.
  if (isPublicRequest(config.url)) {
    return config;
  }

  const accessToken = await getAccessToken();

  if (accessToken) {
    if (!config.headers) {
      config.headers = new AxiosHeaders();
    }

    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }

  return config;
};

/**
 * RESPONSE INTERCEPTOR
 *
 * Handles expired access tokens.
 */
const responseErrorInterceptor = async (error: AxiosError): Promise<never> => {
  if (isBlockedByMaintenance(error)) return Promise.reject(error);
  logApiError(error);

  // "Service unavailable" may mean maintenance has just begun.
  if (error.response?.status === 503) {
    void useMaintenanceStore.getState().check();
  }

  const originalRequest = error.config;

  // Only handle unauthorized responses.
  if (error.response?.status !== 401 || !originalRequest) {
    return Promise.reject(error);
  }

  // Never refresh authentication endpoints.
  if (isPublicRequest(originalRequest.url)) {
    return Promise.reject(error);
  }

  // Prevent infinite retry loops.
  if (originalRequest._retry) {
    return Promise.reject(error);
  }

  originalRequest._retry = true;

  try {
    /**
     * File 05 handles:
     * - Refresh token retrieval
     * - Token rotation
     * - Concurrent refresh requests
     * - Session clearing on invalid refresh tokens
     */
    const newAccessToken = await refreshAccessToken();

    if (!newAccessToken) {
      return Promise.reject(error);
    }

    // Replace the expired access token.
    if (!originalRequest.headers) {
      originalRequest.headers = new AxiosHeaders();
    }

    originalRequest.headers.set("Authorization", `Bearer ${newAccessToken}`);

    // Retry the original request exactly once.
    return apiClient.request(originalRequest);
  } catch (refreshError) {
    const isAuthFailure =
      (isAxiosError(refreshError) &&
        refreshError.response != null &&
        [401, 403].includes(refreshError.response.status)) ||
      !isAxiosError(refreshError);

    if (isAuthFailure) {
      void useAuthStore.getState().logout();
    }

    return Promise.reject(refreshError);
  }
};

/**
 * INSTALL API INTERCEPTORS
 *
 * Register interceptors once when this module loads.
 */
export const installApiInterceptors = (): void => {
  apiClient.interceptors.request.use(requestInterceptor, (error: AxiosError) =>
    Promise.reject(error),
  );

  apiClient.interceptors.response.use((response) => {
    logApiResponse(response);
    return response;
  }, responseErrorInterceptor);

  /**
   * Raw Axios calls (currently the token refresh request) use the
   * default instance, so log those too without adding auth interceptors.
   */
  axios.interceptors.request.use(
    (config) => beginApiLog(blockDuringMaintenance(config)),
    (error: AxiosError) => Promise.reject(error),
  );

  axios.interceptors.response.use(
    (response) => {
      logApiResponse(response);
      return response;
    },
    (error: AxiosError) => {
      if (!isBlockedByMaintenance(error)) logApiError(error);
      return Promise.reject(error);
    },
  );

  if (chatbotClient) {
    // Auth: attach Bearer token to every chatbot request (same as main apiClient)
    chatbotClient.interceptors.request.use(
      async (config) => {
        blockDuringMaintenance(config);
        beginApiLog(config);
        const accessToken = await getAccessToken();
        if (accessToken) {
          if (!config.headers) config.headers = new AxiosHeaders();
          config.headers.set('Authorization', `Bearer ${accessToken}`);
        }
        return config;
      },
      (error: AxiosError) => Promise.reject(error),
    );

    chatbotClient.interceptors.response.use(
      (response) => {
        logApiResponse(response);
        return response;
      },
      (error: AxiosError) => {
        if (!isBlockedByMaintenance(error)) logApiError(error);
        return Promise.reject(error);
      },
    );
  }
};

/**
 * Automatically install interceptors.
 */
installApiInterceptors();
