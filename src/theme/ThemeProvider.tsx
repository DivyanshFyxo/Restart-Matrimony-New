import { useEffect } from 'react';
import { colorScheme } from 'nativewind';

import { useThemeStore } from '@/store/themeStore';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeMode = useThemeStore((state) => state.themeMode);

  // Applies the in-app choice everywhere: `dark:` classes, useColorScheme(),
  // the keyboard, native pickers and the status bar.
  useEffect(() => {
    colorScheme.set(themeMode);
  }, [themeMode]);

  return <>{children}</>;
}
