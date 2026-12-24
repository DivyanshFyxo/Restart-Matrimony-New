import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { colorScheme } from 'nativewind';

import { useThemeStore } from '@/store/themeStore';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const { themeMode, setIsDark } = useThemeStore();

  useEffect(() => {
    const isDark = themeMode === 'system'
      ? systemScheme === 'dark'
      : themeMode === 'dark';
    setIsDark(isDark);
  }, [themeMode, systemScheme, setIsDark]);

  // Applies the in-app choice everywhere: `dark:` classes, useColorScheme(),
  // the keyboard, native pickers and the status bar.
  useEffect(() => {
    colorScheme.set(themeMode);
  }, [themeMode]);

  return <>{children}</>;
}

export function useThemeMode() {
  return useThemeStore((state) => ({
    themeMode: state.themeMode,
    setThemeMode: state.setThemeMode,
    isDark: state.isDark,
  }));
}