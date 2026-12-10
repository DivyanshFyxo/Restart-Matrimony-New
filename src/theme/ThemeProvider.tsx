import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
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

  return <>{children}</>;
}

export function useThemeMode() {
  return useThemeStore((state) => ({
    themeMode: state.themeMode,
    setThemeMode: state.setThemeMode,
    isDark: state.isDark,
  }));
}