import { env } from '@/config/env';
import { normalizeUrl } from '@/utils/strings';
import { API_ENDPOINTS } from './endpoints';

const API_VERSION = 'v1';
const API_PREFIX = `/api/${API_VERSION}`;

/**
 * Main and chatbot backend URLs.
 */
const mainBaseURL = `${normalizeUrl(env.apiUrl)}${API_PREFIX}`;

const chatbotBaseURL = env.chatBotApiUrl
    ? normalizeUrl(env.chatBotApiUrl)
    : undefined;

/**
 * Authentication endpoints that do not require an existing
 * access token.
 *
 * These paths are relative to the /api/v1 base URL.
 */
export const PUBLIC_AUTH_ENDPOINTS = [
    API_ENDPOINTS.AUTH.SEND_OTP,
    API_ENDPOINTS.AUTH.VERIFY_OTP,
    API_ENDPOINTS.AUTH.SIGN_UP,
    API_ENDPOINTS.AUTH.REFRESH,
    API_ENDPOINTS.AUTH.SEND_MOBILE_OTP,
    API_ENDPOINTS.AUTH.VERIFY_MOBILE,
    API_ENDPOINTS.AUTH.EMAIL_SEND_OTP,
    API_ENDPOINTS.AUTH.EMAIL_VERIFY,
] as const;

function normalizeEndpoint(endpoint: string): string {
    const pathWithoutQuery = endpoint.split('?')[0] ?? '';
    const path = pathWithoutQuery.split('#')[0] ?? '';
    return `/${path.replace(/^\/+|\/+$/g, '')}`;
}

/**
 * Check whether an API endpoint is public.
 *
 * The Axios request interceptor will use this helper
 * to decide whether to attach the access token.
 */
export function isPublicAuthEndpoint(
    endpoint?: string,
): boolean {
    if (!endpoint) {
        return false;
    }

    const normalizedEndpoint = normalizeEndpoint(endpoint);

    return PUBLIC_AUTH_ENDPOINTS.some(
        (publicEndpoint) =>
            normalizeEndpoint(publicEndpoint) === normalizedEndpoint,
    );
}

/**
 * Central application API configuration.
 *
 * Import this object instead of repeating API settings
 * in different files.
 */
export const API_CONFIG = {
    version: API_VERSION,
    prefix: API_PREFIX,

    main: {
        baseURL: mainBaseURL,
        timeout: env.requestTimeoutMs,
    },

    chatbot: {
        baseURL: chatbotBaseURL,
        timeout: env.requestTimeoutMs,
        enabled: Boolean(chatbotBaseURL),
    },

    headers: {
        accept: 'application/json',
        contentType: 'application/json',
    },

    authentication: {
        publicEndpoints: PUBLIC_AUTH_ENDPOINTS,
        authorizationScheme: 'Bearer',
    },

    network: {
        withCredentials: false,
    },

    logging: {
        enabled: env.isDevelopment,
        logRequestHeaders: false,
        logResponseHeaders: false,
        logTokens: false,
    },
} as const;
