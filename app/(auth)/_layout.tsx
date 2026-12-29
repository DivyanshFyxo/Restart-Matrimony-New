import { Stack } from 'expo-router';

import { useAppTheme } from '@/theme/useAppTheme';

export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  const { isDark } = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        // Same as the screens, so nothing flashes while they slide.
        contentStyle: { backgroundColor: isDark ? '#130F1A' : '#F8F5FF' },
      }}
    />
  );
}
