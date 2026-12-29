import { useEffect, useState } from "react";
import { BackHandler, Keyboard, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { EmptyScene } from "@/components/ui/EmptyScene";
import { useMaintenanceStore } from "@/store/maintenanceStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { shareApp } from "@/utils/shareApp";

/** Covers the whole app while the server is under maintenance. */
export function MaintenanceScreen() {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const check = useMaintenanceStore((s) => s.check);
  const [checking, setChecking] = useState(false);
  const [triedOnce, setTriedOnce] = useState(false);

  useEffect(() => {
    Keyboard.dismiss();
    // Android back leaves the app instead of moving the screens underneath.
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        BackHandler.exitApp();
        return true;
      },
    );
    return () => subscription.remove();
  }, []);

  const checkAgain = async () => {
    setChecking(true);
    await check();
    // Still here, so it is not over yet.
    setChecking(false);
    setTriedOnce(true);
  };

  return (
    <View
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom + spacing.lg,
        },
      ]}
    >
      <EmptyScene
        art="maintenance"
        title="We’ll be back soon"
        message="Restart Matrimony is under maintenance while we make some improvements. Your profile, matches and messages are safe."
        action={{
          label: "Check again",
          onPress: () => void checkAgain(),
          loading: checking,
        }}
        secondaryAction={{
          label: "Share app",
          icon: <AppIcon name="share" size={ms(20)} />,
          onPress: () => void shareApp(),
        }}
      />
      <AppText
        variant="caption"
        color="textMuted"
        align="center"
        accessibilityLiveRegion="polite"
        style={{ paddingHorizontal: spacing.xl }}
      >
        {triedOnce && !checking
          ? "Still under maintenance. Please try again in a little while."
          : "The app will open by itself when we are done."}
      </AppText>
    </View>
  );
}
