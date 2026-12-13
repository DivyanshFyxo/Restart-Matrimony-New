import { create } from 'zustand';

import { tokenManager } from '@/api/client/tokenManager';
import { queryClient } from '@/provider/queryClient';
import { useProfileStore as useServerProfileStore } from '@/api/profile/store/profile.store';
import { useProfileStore as useProfileDraftStore } from '@/store/profileStore';
import { useMatchesStore } from '@/api/matches/store/matches.store';
import { useChatStore } from '@/api/chat/store/chat.store';
import { useNotificationsStore } from '@/api/notifications/store/notifications.store';
import type {
    AuthResponseData,
    AuthUser,
    AuthSession as BackendAuthSession,
} from '@/api/auth/api/auth.type';
import type { User } from '@/schemas/auth';
import { tokenStorage } from '@/utils/storage';

export type AuthSession = Omit<BackendAuthSession, 'user'> & {
    user: User | null;
};

/**
 * Single source of truth for the signed-in session.
 *
 * It is consumed in two ways:
 * - as a Zustand hook with selectors (`useAuthStore((s) => s.isReady)`)
 * - as an imperative store by the older `useAuth` hook (`authStore.setSession`)
 */
export type AuthStoreState = {
    session: AuthSession;
    /** Convenience field for screens that only need the current user. */
    user: User | null;
    isHydrated: boolean;
    /** Alias of `isHydrated`, used by the root navigation guard. */
    isReady: boolean;

    bootstrap: () => Promise<void>;
    signIn: (session: {
        accessToken: string;
        refreshToken: string;
        user: User | null;
    }) => Promise<void>;
    logout: () => Promise<void>;
    setUser: (user: User | AuthUser | null) => void;

    // Compatibility API used by features/auth/hooks/useAuth.tsx
    initialize: () => Promise<void>;
    setSession: (data: AuthResponseData) => Promise<void>;
    clearSession: () => Promise<void>;
};

const emptySession: AuthSession = {
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
};

/** Backend users may omit `name` or use a numeric id; screens need both. */
const toUser = (value?: AuthUser | User | null): User | null => {
    if (!value) return null;

    const fullName =
        'name' in value && typeof value.name === 'string' && value.name.trim()
            ? value.name.trim()
            : [
                'firstName' in value && typeof value.firstName === 'string' ? value.firstName : '',
                'lastName' in value && typeof value.lastName === 'string' ? value.lastName : '',
            ]
                .filter(Boolean)
                .join(' ')
                .trim();

    return {
        id: String(value.id),
        name: fullName || 'Member',
        ...('phone' in value && typeof value.phone === 'string' ? { phone: value.phone } : {}),
        ...('mobile' in value && typeof value.mobile === 'string' ? { phone: value.mobile } : {}),
        ...('phoneNumber' in value && typeof value.phoneNumber === 'string' ? { phone: value.phoneNumber } : {}),
        ...('email' in value && typeof value.email === 'string' ? { email: value.email } : {}),
    };
};

let bootstrapPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStoreState>()((set, get) => {
    const applySession = (session: AuthSession) =>
        set({
            session,
            user: session.user,
            isHydrated: true,
            isReady: true,
        });

    /**
     * A cold start restores tokens but not the user object. Fetch the profile
     * once so identity-dependent features (chat bubble ownership, message
     * participant matching) know who is signed in.
     */
    const hydrateUserFromProfile = async (accessToken: string): Promise<void> => {
        try {
            const { profileFeatureApi } = await import('@/api/profile/api/profile.api');
            const profile = await profileFeatureApi.getMyProfile();

            if (get().session.accessToken !== accessToken) return;

            get().setUser({
                id: profile.id,
                firstName: profile.firstName,
                lastName: profile.lastName,
                email: profile.email,
                phone: profile.phoneNumber,
            });
        } catch {
            // Keep the valid session; the next profile fetch will retry.
        }
    };

    return {
        session: emptySession,
        user: null,
        isHydrated: false,
        isReady: false,

        bootstrap: () => {
            if (get().isHydrated) return Promise.resolve();
            if (bootstrapPromise) return bootstrapPromise;

            bootstrapPromise = (async () => {
                try {
                    const [accessToken, refreshToken, cachedUser] = await Promise.all([
                        tokenManager.getAccessToken(),
                        tokenManager.getRefreshToken(),
                        tokenStorage.readUser(),
                    ]);

                    applySession({
                        user: get().session.user ?? cachedUser,
                        accessToken,
                        refreshToken,
                        isAuthenticated: Boolean(accessToken),
                    });

                    // Older sessions have no cached user; fetch it in the
                    // background so the splash screen never waits on the network.
                    if (accessToken && !get().session.user?.id) {
                        void hydrateUserFromProfile(accessToken);
                    }
                } catch {
                    applySession(emptySession);
                } finally {
                    bootstrapPromise = null;
                }
            })();

            return bootstrapPromise;
        },

        signIn: async ({ accessToken, refreshToken, user }) => {
            const previousUserId = get().session.user?.id;
            const normalizedUser = toUser(user);
            const nextUserId = normalizedUser?.id;
            if (previousUserId && previousUserId !== nextUserId) {
                queryClient.clear();
                useServerProfileStore.getState().clearProfile();
                useProfileDraftStore.getState().clearDraft();
                useMatchesStore.getState().clear();
                useChatStore.getState().clear();
                useNotificationsStore.getState().clear();
            }
            await tokenManager.saveTokens({ accessToken, refreshToken });
            if (normalizedUser) await tokenStorage.saveUser(normalizedUser);
            applySession({
                user: normalizedUser,
                accessToken,
                refreshToken,
                isAuthenticated: true,
            });
        },

        logout: async () => {
            try {
                const refreshToken = await tokenManager.getRefreshToken();
                if (refreshToken) {
                    const { authApi } = await import('@/api/auth');
                    await authApi.logout(refreshToken);
                }
            } catch {
                // Clear the local session even when the network is unavailable.
            } finally {
                queryClient.clear();
                useServerProfileStore.getState().clearProfile();
                useProfileDraftStore.getState().clearDraft();
                useMatchesStore.getState().clear();
                useChatStore.getState().clear();
                useNotificationsStore.getState().clear();
                await tokenManager.clearTokens();
                await tokenStorage.clearUser();
                applySession(emptySession);
            }
        },

        setUser: (value) => {
            const user = toUser(value);
            set((state) => ({
                user,
                session: { ...state.session, user },
            }));
            if (user) void tokenStorage.saveUser(user);
        },

        initialize: () => get().bootstrap(),

        setSession: async ({ accessToken, refreshToken, user }) => {
            await get().signIn({
                accessToken,
                refreshToken,
                user: toUser(user),
            });
        },

        clearSession: () => get().logout(),
    };
});

export const selectIsLoggedIn = (state: AuthStoreState): boolean =>
    state.session.isAuthenticated;

/** Imperative wrapper kept for the older hook-based auth API. */
export const authStore = {
    getSnapshot: () => useAuthStore.getState(),
    subscribe: (listener: () => void) => useAuthStore.subscribe(listener),
    initialize: () => useAuthStore.getState().initialize(),
    setSession: (data: AuthResponseData) => useAuthStore.getState().setSession(data),
    setUser: (user: User | AuthUser | null) => useAuthStore.getState().setUser(user),
    clearSession: () => useAuthStore.getState().clearSession(),
};
