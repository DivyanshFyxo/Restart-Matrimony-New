
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { userSchema, type AuthTokens, type User } from '@/schemas/auth';

const ACCESS_TOKEN_KEY = 'rm.accessToken';
const REFRESH_TOKEN_KEY = 'rm.refreshToken';
const USER_KEY = 'rm.user';

const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

const isWeb = Platform.OS === 'web';

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, secureOptions);
}

async function getItem(key: string): Promise<string | null> {
  if (isWeb) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key, secureOptions);
}

async function removeItem(key: string): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key, secureOptions);
}

export const tokenStorage = {
  async save(tokens: AuthTokens): Promise<void> {
    await Promise.all([
      setItem(ACCESS_TOKEN_KEY, tokens.accessToken),
      setItem(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
  },

  async read(): Promise<AuthTokens | null> {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        getItem(ACCESS_TOKEN_KEY),
        getItem(REFRESH_TOKEN_KEY),
      ]);
      if (!accessToken || !refreshToken) return null;
      return { accessToken, refreshToken };
    } catch {
      // Keychain can throw after a device restore; treat as signed out.
      return null;
    }
  },

  async getAccessToken(): Promise<string | null> {
    try {
      return await getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  /** Cached profile so a signed-in user can open the app offline. */
  async saveUser(user: User): Promise<void> {
    await setItem(USER_KEY, JSON.stringify(user));
  },

  async readUser(): Promise<User | null> {
    try {
      const raw = await getItem(USER_KEY);
      if (!raw) return null;
      const parsed = userSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },

  async clearUser(): Promise<void> {
    await removeItem(USER_KEY);
  },

  async clear(): Promise<void> {
    await Promise.allSettled([
      removeItem(ACCESS_TOKEN_KEY),
      removeItem(REFRESH_TOKEN_KEY),
      removeItem(USER_KEY),
    ]);
  },
};
