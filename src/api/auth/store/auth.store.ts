/**
 * Compatibility barrel for the legacy auth API.
 *
 * The session itself lives in the app-wide store so the navigation guard,
 * sidebar and feature hook all observe the same state.
 */
export {
    authStore,
    selectIsLoggedIn,
    useAuthStore,
} from '@/store/authStore';
export type { AuthStoreState as AuthState } from '@/store/authStore';
