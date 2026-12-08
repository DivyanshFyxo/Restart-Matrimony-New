import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const ONBOARDING_KEY = 'rm.hasOnboarded';

type OnboardingState = {
  hasOnboarded: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  complete: () => Promise<void>;
  reset: () => Promise<void>;
};

let hydratePromise: Promise<void> | null = null;

/**
 * Not a secret, so it lives in AsyncStorage (cleared on uninstall),
 * unlike the iOS keychain which would survive a reinstall.
 */
export const useOnboardingStore = create<OnboardingState>()((set) => ({
  hasOnboarded: false,
  isHydrated: false,

  hydrate: () => {
    hydratePromise ??= (async () => {
      try {
        const value = await AsyncStorage.getItem(ONBOARDING_KEY);
        set({ hasOnboarded: value === '1' });
      } catch {
        set({ hasOnboarded: false });
      } finally {
        set({ isHydrated: true });
      }
    })();
    return hydratePromise;
  },

  complete: async () => {
    set({ hasOnboarded: true });
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // Worst case the user sees onboarding again next launch.
    }
  },

  reset: async () => {
    set({ hasOnboarded: false });
    await AsyncStorage.removeItem(ONBOARDING_KEY).catch(() => undefined);
  },
}));
