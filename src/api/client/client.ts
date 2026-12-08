// import { AxiosError, AxiosHeaders, create, type InternalAxiosRequestConfig } from 'axios';

// import { env } from '@/config/env';
// import { refreshResponseSchema, type AuthTokens } from '@/schemas/auth';

// import { tokenStorage } from '@/utils/storage';

// import { ENDPOINTS } from './endpoints';

// declare module 'axios' {
//   interface InternalAxiosRequestConfig {
//     _retry?: boolean;
//     skipAuth?: boolean;
//   }
//   interface AxiosRequestConfig {
//     skipAuth?: boolean;
//   }
// }

// export const REFRESH_PATH = ENDPOINTS.auth.refresh;

// export const apiClient = create({
//   baseURL: env.apiUrl,
//   timeout: env.requestTimeoutMs,
//   headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
// });

// /** Bare instance with no interceptors, so refresh can never recurse. */
// const refreshClient = create({
//   baseURL: env.apiUrl,
//   timeout: env.requestTimeoutMs,
//   headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
// });

// // ---- Session-expired hook (set by the auth store to avoid a circular import) ----

// type SessionExpiredHandler = () => void;
// let onSessionExpired: SessionExpiredHandler | null = null;

// export function setSessionExpiredHandler(handler: SessionExpiredHandler | null): void {
//   onSessionExpired = handler;
// }

// // ---- Request: attach Bearer token ----

// apiClient.interceptors.request.use(async (config) => {
//   if (config.skipAuth) return config;
//   const token = await tokenStorage.getAccessToken();
//   if (token) {
//     const headers = AxiosHeaders.from(config.headers);
//     headers.set('Authorization', `Bearer ${token}`);
//     config.headers = headers;
//   }
//   return config;
// });

// // ---- Response: refresh once on 401, then log out ----

// /** Shared in-flight refresh so N parallel 401s trigger exactly one refresh call. */
// let refreshPromise: Promise<string> | null = null;

// async function refreshAccessToken(): Promise<string> {
//   const current = await tokenStorage.read();
//   if (!current) throw new Error('No refresh token');

//   const { data } = await refreshClient.post<unknown>(REFRESH_PATH, {
//     refreshToken: current.refreshToken,
//   });
//   const parsed = refreshResponseSchema.parse(data);
//   const next: AuthTokens = {
//     accessToken: parsed.accessToken,
//     refreshToken: parsed.refreshToken ?? current.refreshToken,
//   };
//   await tokenStorage.save(next);
//   return next.accessToken;
// }

// function getRefreshedToken(): Promise<string> {
//   refreshPromise ??= refreshAccessToken().finally(() => {
//     refreshPromise = null;
//   });
//   return refreshPromise;
// }

// apiClient.interceptors.response.use(
//   (response) => response,
//   async (error: unknown) => {
//     if (!(error instanceof AxiosError) || !error.config) throw error;

//     const original: InternalAxiosRequestConfig = error.config;
//     const isUnauthorized = error.response?.status === 401;

//     if (!isUnauthorized || original.skipAuth || original._retry) {
//       throw error;
//     }

//     original._retry = true;

//     let newToken: string;
//     try {
//       newToken = await getRefreshedToken();
//     } catch (refreshError) {

//       if (refreshError instanceof AxiosError && !refreshError.response) {
//         throw refreshError;
//       }
//       await tokenStorage.clear();
//       onSessionExpired?.();
//       throw error;
//     }

//     const headers = AxiosHeaders.from(original.headers);
//     headers.set('Authorization', `Bearer ${newToken}`);
//     original.headers = headers;
//     return apiClient(original);
//   },
// );



import {
  type AxiosInstance,
  type CreateAxiosDefaults,
  create,
} from 'axios';
import { env } from '@/config/env';
const API_VERSION_PATH = '/api/v1';

function normalizeBaseURL(url: string): string {
  return url.replace(/\/+$/, '');
}

const API_BASE_URL = `${normalizeBaseURL(
  env.apiUrl,
)}${API_VERSION_PATH}`;

const commonAxiosConfig: CreateAxiosDefaults = {
  timeout: env.requestTimeoutMs,

  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },

  /**
   * Do not send browser cookies automatically.
   * Authentication will use Bearer tokens.
   */
  withCredentials: false,

  /**
   * Keep response data in its original format.
   */
  responseType: 'json',
};

/**
 * Create an Axios instance with the common configuration.
 */
function createApiClient(
  baseURL: string,
): AxiosInstance {
  return create({
    ...commonAxiosConfig,
    baseURL,
  });
}

/**
 * Main Matrimony API client.
 *
 * Used for:
 * - Authentication
 * - User profile
 * - Matches
 * - Interests
 * - Likes
 * - Notifications
 * - KYC
 * - Uploads
 */
export const apiClient = createApiClient(API_BASE_URL);

/**
 * Chatbot API client.
 *
 * Uses a separate backend URL because your chatbot
 * service runs independently from the main API.
 */
export const chatbotClient = env.chatBotApiUrl
  ? createApiClient(normalizeBaseURL(env.chatBotApiUrl))
  : null;

/**
 * Export base URLs for debugging and API configuration.
 *
 * Do not log access tokens or refresh tokens.
 */
export const API_URLS = {
  main: API_BASE_URL,
  chatbot: chatbotClient
    ? normalizeBaseURL(env.chatBotApiUrl!)
    : undefined,
} as const;
