import '../global.css';

// Registers the Axios request/response interceptors (auth token + API logging).
// Must run before any API call, so keep this import regardless of it looking unused.
import '@/api/client/interceptors';

import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { isRunningInExpoGo } from 'expo';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';

import { Sidebar } from '@/components/sidebar';
import { AnimatedSplash } from '@/components/splash/AnimatedSplash';
import { AppProviders } from '@/provider/AppProviders';
import { selectIsLoggedIn, useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { setActiveScreen } from '@/utils/logger';

// Native splash (plain background) stays up until the animated splash has laid out.
void SplashScreen.preventAutoHideAsync();
// `setOptions` is unavailable in Expo Go; only configure the fade in real builds.
if (!isRunningInExpoGo()) {
  SplashScreen.setOptions({ duration: 150, fade: true });
}

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
      <StatusBar style="auto" />
    </AppProviders>
  );
}

function RootNavigator() {
  const pathname = usePathname();

  const authReady = useAuthStore((s) => s.isReady);
  const isLoggedIn = useAuthStore(selectIsLoggedIn);
  const bootstrap = useAuthStore((s) => s.bootstrap);

  const onboardingHydrated = useOnboardingStore((s) => s.isHydrated);
  const hasOnboarded = useOnboardingStore((s) => s.hasOnboarded);
  const hydrateOnboarding = useOnboardingStore((s) => s.hydrate);

  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [splashDone, setSplashDone] = useState(false);
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    setActiveScreen(pathname);
  }, [pathname]);

  useEffect(() => {
    void bootstrap();
    void hydrateOnboarding();
  }, [bootstrap, hydrateOnboarding]);

  // A font failure shouldn't block the app; it falls back to the system font.
  const isReady = authReady && onboardingHydrated && (fontsLoaded || fontError !== null);

  return (
    <>
      {isReady ? (
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Protected guard={isLoggedIn} redirectTo={hasOnboarded ? '/welcome' : '/intro'}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
            <Stack.Screen name="screen/profile/[id]" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="screen/home/recent-activity" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="settings" />
          </Stack.Protected>

          <Stack.Protected guard={!isLoggedIn && !hasOnboarded} redirectTo={isLoggedIn ? '/' : '/welcome'}>
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>

          <Stack.Protected guard={!isLoggedIn && hasOnboarded} redirectTo={isLoggedIn ? '/' : '/intro'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      ) : null}

      {isReady ? <Sidebar /> : null}

      {/* Navigator mounts underneath while the splash plays, then the splash fades out over it. */}
      {splashDone ? null : <AnimatedSplash ready={isReady} onFinish={handleSplashFinish} />}
    </>
  );
}
