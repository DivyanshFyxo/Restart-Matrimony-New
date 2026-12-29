import "../global.css";

// Registers the Axios request/response interceptors (auth token + API logging).
// Must run before any API call, so keep this import regardless of it looking unused.
import "@/api/client/interceptors";

import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { isRunningInExpoGo } from "expo";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  usePathname,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";

import { LogoutCurtain } from "@/components/auth/LogoutCurtain";
import { MaintenanceScreen } from "@/components/maintenance/MaintenanceScreen";
import { Sidebar } from "@/components/sidebar";
import { AnimatedSplash } from "@/components/splash/AnimatedSplash";
import { PhotoErrorSheet } from "@/components/ui/PhotoErrorSheet";
import { AppProviders } from "@/provider/AppProviders";
import { selectIsLoggedIn, useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useChatbotStore } from "@/store/chatbotStore";
import {
  useBadgeSync,
  useNewMessageNotifications,
  usePushNotifications,
} from "@/hooks/usePushNotifications";
import { useMaintenanceCheck } from "@/hooks/useMaintenanceCheck";
import { useAppTheme } from "@/theme/useAppTheme";
import { setActiveScreen } from "@/utils/logger";

// Native splash (plain background) stays up until the animated splash has laid out.
void SplashScreen.preventAutoHideAsync();
// `setOptions` is unavailable in Expo Go; only configure the fade in real builds.
if (!isRunningInExpoGo()) {
  SplashScreen.setOptions({ duration: 150, fade: true });
}

export { ErrorBoundary } from "expo-router";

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
  const { colors, isDark } = useAppTheme();
  // The navigator's own background shows at the edges while a page slides.
  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, background: colors.background },
    };
  }, [isDark, colors.background]);

  // The first API call. Nothing else is requested until it has answered.
  const { isChecked, isUnderMaintenance } = useMaintenanceCheck();
  const canStart = isChecked && !isUnderMaintenance;

  const authReady = useAuthStore((s) => s.isReady);
  const isLoggedIn = useAuthStore(selectIsLoggedIn);
  const bootstrap = useAuthStore((s) => s.bootstrap);

  const onboardingHydrated = useOnboardingStore((s) => s.isHydrated);
  const hasOnboarded = useOnboardingStore((s) => s.hasOnboarded);
  const hydrateOnboarding = useOnboardingStore((s) => s.hydrate);

  const chatbotHydrated = useChatbotStore((s) => s.isHydrated);
  const hydrateChatbot = useChatbotStore((s) => s.hydrate);
  const opensRestartAi = useChatbotStore((s) => s.opensAfterSignIn);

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
    void hydrateOnboarding();
  }, [hydrateOnboarding]);

  // Both of these call the server, so they wait for the health check.
  useEffect(() => {
    if (!canStart) return;
    void bootstrap();
    void hydrateChatbot();
  }, [canStart, bootstrap, hydrateChatbot]);

  // A font failure shouldn't block the app; it falls back to the system font.
  const fontsReady = fontsLoaded || fontError !== null;
  const isReady =
    authReady && onboardingHydrated && chatbotHydrated && fontsReady;

  // Push notifications: register device token + route notification taps.
  usePushNotifications();
  // Local notifications for new messages when not viewing that chat.
  useNewMessageNotifications();
  // Keep app badge in sync with unread counts; invalidate on socket events.
  useBadgeSync();

  return (
    <ThemeProvider value={navigationTheme}>
      {isReady ? (
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "fade",
            // Without it, dark mode flashes white between screens.
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected
            guard={isLoggedIn}
            redirectTo={hasOnboarded ? "(auth)" : "(onboarding)"}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
            <Stack.Screen
              name="screen/profile/[id]"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/article/[id]"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/home/recent-activity"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/update-profile/basicInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/LocationInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/aboutMeinfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/profileDetailsInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/lifeStyleInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/intrestInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/gellery"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/physicalInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/ReligionInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/careerLocationInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/update-profile/FamilyInfo"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="screen/ai-chatbot"
              options={{ headerShown: false, animation: "fade" }}
            />
            <Stack.Screen
              name="screen/restart-meter"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/saved-profiles"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/liked-profiles"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/favorites"
              options={{ headerShown: false, animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="screen/match-filters"
              options={{ headerShown: false, animation: "slide_from_bottom" }}
            />
            <Stack.Screen name="settings" />
          </Stack.Protected>

          <Stack.Protected
            guard={!isLoggedIn && !hasOnboarded}
            redirectTo={isLoggedIn ? "(tabs)" : "(auth)"}
          >
            <Stack.Screen name="(onboarding)" />
          </Stack.Protected>

          <Stack.Protected
            guard={!isLoggedIn && hasOnboarded}
            redirectTo={
              isLoggedIn
                ? opensRestartAi
                  ? "screen/ai-chatbot"
                  : "(tabs)"
                : "(onboarding)"
            }
          >
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      ) : null}

      {isReady && !isUnderMaintenance ? <Sidebar /> : null}
      {isReady && !isUnderMaintenance ? <PhotoErrorSheet /> : null}
      <LogoutCurtain />
      {isUnderMaintenance && fontsReady ? <MaintenanceScreen /> : null}

      {/* Navigator mounts underneath while the splash plays, then the splash fades out over it. */}
      {splashDone ? null : (
        <AnimatedSplash
          ready={isReady || (isUnderMaintenance && fontsReady)}
          onFinish={handleSplashFinish}
        />
      )}
    </ThemeProvider>
  );
}
