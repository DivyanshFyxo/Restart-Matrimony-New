import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark' | 'system';

type ThemeState = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
  setIsDark: (isDark: boolean) => void;
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      isDark: false,
      setThemeMode: (themeMode) => set({ themeMode }),
      setIsDark: (isDark) => set({ isDark }),
    }),
    {
      name: 'theme-preferences',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);