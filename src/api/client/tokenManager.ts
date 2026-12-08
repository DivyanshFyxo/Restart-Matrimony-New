
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEYS = {
    ACCESS_TOKEN: 'restart_matrimony_access_token',
    REFRESH_TOKEN: 'restart_matrimony_refresh_token',
} as const;

export type AuthTokens = {
    accessToken: string;
    refreshToken: string;
};

/**
 * SecureStore options.
 *
 * iOS:
 * Tokens are accessible only while the device is unlocked.
 * They are not migrated to another device through backups.
 *
 * Android:
 * Expo SecureStore uses encrypted SharedPreferences.
 */
const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
    keychainAccessible:
        SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/**
 * Validate token values before saving.
 */
function validateToken(
    token: string,
    tokenName: string,
): void {
    if (typeof token !== 'string' || token.trim().length === 0) {
        throw new Error(
            `[TokenManager] Invalid ${tokenName}.`,
        );
    }
}

/**
 * Save access and refresh tokens.
 *
 * Both values are stored in secure device storage.
 */
async function saveTokens(tokens: AuthTokens): Promise<void> {
    validateToken(tokens.accessToken, 'access token');
    validateToken(tokens.refreshToken, 'refresh token');

    try {
        await SecureStore.setItemAsync(
            TOKEN_KEYS.ACCESS_TOKEN,
            tokens.accessToken,
            SECURE_STORE_OPTIONS,
        );

        await SecureStore.setItemAsync(
            TOKEN_KEYS.REFRESH_TOKEN,
            tokens.refreshToken,
            SECURE_STORE_OPTIONS,
        );
    } catch {
        /**
         * Do not log token values or expose them in errors.
         */
        throw new Error(
            '[TokenManager] Unable to securely save authentication tokens.',
        );
    }
}

/**
 * Retrieve the access token.
 */
async function getAccessToken(): Promise<string | null> {
    try {
        return await SecureStore.getItemAsync(
            TOKEN_KEYS.ACCESS_TOKEN,
            SECURE_STORE_OPTIONS,
        );
    } catch {
        throw new Error(
            '[TokenManager] Unable to retrieve access token.',
        );
    }
}

/**
 * Retrieve the refresh token.
 */
async function getRefreshToken(): Promise<string | null> {
    try {
        return await SecureStore.getItemAsync(
            TOKEN_KEYS.REFRESH_TOKEN,
            SECURE_STORE_OPTIONS,
        );
    } catch {
        throw new Error(
            '[TokenManager] Unable to retrieve refresh token.',
        );
    }
}

/**
 * Remove both tokens.
 *
 * Call this after logout or when the refresh session
 * becomes permanently invalid.
 */
async function clearTokens(): Promise<void> {
    try {
        await Promise.all([
            SecureStore.deleteItemAsync(
                TOKEN_KEYS.ACCESS_TOKEN,
                SECURE_STORE_OPTIONS,
            ),
            SecureStore.deleteItemAsync(
                TOKEN_KEYS.REFRESH_TOKEN,
                SECURE_STORE_OPTIONS,
            ),
        ]);
    } catch {
        throw new Error(
            '[TokenManager] Unable to clear authentication tokens.',
        );
    }
}

/**
 * Check whether an access token exists.
 *
 * This does not verify whether the token is expired.
 */
async function hasAccessToken(): Promise<boolean> {
    const token = await getAccessToken();
    return Boolean(token);
}

/**
 * Check whether a refresh token exists.
 */
async function hasRefreshToken(): Promise<boolean> {
    const token = await getRefreshToken();
    return Boolean(token);
}

/**
 * Public token manager API.
 *
 * Import this object wherever token operations are required.
 */
export {
    saveTokens,
    getAccessToken,
    getRefreshToken,
    clearTokens,
    hasAccessToken,
    hasRefreshToken,
};

export const tokenManager = {
    saveTokens,
    getAccessToken,
    getRefreshToken,
    clearTokens,
    hasAccessToken,
    hasRefreshToken,
} as const;
