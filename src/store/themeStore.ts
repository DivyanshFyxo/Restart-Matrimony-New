import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark';

type ThemeState = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
};

/** Light unless the user picks Dark in the sidebar. The phone's own setting is ignored. */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeMode: 'light',
      setThemeMode: (themeMode) => set({ themeMode }),
    }),
    {
      name: 'theme-preferences',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ themeMode }) => ({ themeMode }),
      version: 2,
      // Older versions also saved 'system', which no longer exists.
      migrate: (persisted) => {
        const saved = persisted as { themeMode?: string } | undefined;
        return { themeMode: saved?.themeMode === 'dark' ? 'dark' : 'light' } as const;
      },
    },
  ),
);
