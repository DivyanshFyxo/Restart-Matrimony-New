
import axios, { isAxiosError } from 'axios';

import { API_CONFIG } from './apiConfig';
import { tokenManager } from './tokenManager';

/**
 * Backend response structure confirmed by the
 * Restart Backend Postman collection.
 */
type RefreshTokenResponse = {
    success: boolean;
    message?: string;
    data?: {
        accessToken?: string;
        refreshToken?: string;
    };
};

/**
 * Request body expected by the backend.
 */
type RefreshTokenRequest = {
    refreshToken: string;
};

/**
 * One shared refresh operation.
 *
 * All concurrent requests reuse this promise.
 */
let refreshPromise: Promise<string> | null = null;

/**
 * Check whether a value is a non-empty string.
 */
function isValidToken(value: unknown): value is string {
    return (
        typeof value === 'string' &&
        value.trim().length > 0
    );
}

/**
 * Perform one actual refresh request.
 *
 * This uses the raw Axios function instead of apiClient.
 * Therefore, it does not trigger the normal API
 * authentication interceptors or cause a refresh loop.
 */
async function performTokenRefresh(): Promise<string> {
    const currentRefreshToken =
        await tokenManager.getRefreshToken();

    if (!currentRefreshToken) {
        throw new Error(
            '[RefreshToken] No refresh token available.',
        );
    }

    try {
        const response = await axios.post<RefreshTokenResponse>(
            `${API_CONFIG.main.baseURL}/user/auth/refresh-token`,
            {
                refreshToken: currentRefreshToken,
            } satisfies RefreshTokenRequest,
            {
                timeout: API_CONFIG.main.timeout,
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                withCredentials: false,
            },
        );

        const responseData = response.data;

        if (
            !responseData ||
            responseData.success !== true ||
            !responseData.data
        ) {
            throw new Error(
                responseData?.message ||
                '[RefreshToken] Backend rejected token refresh.',
            );
        }

        const { accessToken, refreshToken } =
            responseData.data;

        if (
            !isValidToken(accessToken) ||
            !isValidToken(refreshToken)
        ) {
            throw new Error(
                '[RefreshToken] Backend returned an invalid token pair.',
            );
        }

        /**
         * The backend rotates refresh tokens.
         * Save both new tokens together before returning.
         */
        try {
            await tokenManager.saveTokens({
                accessToken,
                refreshToken,
            });
        } catch (storageError) {
            /**
             * Avoid keeping a partially updated session.
             */
            try {
                await tokenManager.clearTokens();
            } catch {
                // Preserve the original storage error.
            }

            throw storageError;
        }

        return accessToken;
    } catch (error) {
        /**
         * A 401 or 403 means the refresh request was
         * rejected. The current session can no longer
         * be refreshed, so clear its stored tokens.
         *
         * Do not clear tokens for network errors or 5xx
         * errors because those may be temporary.
         */
        if (
            isAxiosError(error) &&
            [401, 403].includes(error.response?.status ?? 0)
        ) {
            try {
                await tokenManager.clearTokens();
            } catch {
                // Do not replace the original refresh error.
            }
        }

        throw error;
    }
}

/**
 * Public refresh function.
 *
 * Returns a fresh access token.
 */
export function refreshAccessToken(): Promise<string> {
    if (!refreshPromise) {
        refreshPromise = performTokenRefresh().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}

/**
 * Reset the in-memory refresh operation.
 *
 * Useful when explicitly ending the session.
 * This does not cancel an already-running network request.
 */
export function resetRefreshState(): void {
    refreshPromise = null;
}
