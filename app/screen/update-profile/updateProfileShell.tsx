import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type UpdateProfileShellProps = {
  title?: string;
  /** Optional line under the title, e.g. "Step 2 of 4". */
  subtitle?: string;
  /** Shows a spinner on the save button and blocks double taps. */
  nextLoading?: boolean;
  /** Disables the save button (e.g. while the form is invalid). */
  submitDisabled?: boolean;
  /** Label of the main button. */
  submitLabel?: string;
  /** Label shown while `nextLoading` is true. */
  loadingLabel?: string;
  /** When false, going back skips the "Discard changes?" prompt. Defaults to true. */
  hasChanges?: boolean;
  onCancel?: () => void;
  onSubmit: () => void;
  children: ReactNode;
};

export function UpdateProfileShell({
  title = "Update profile",
  subtitle,
  nextLoading = false,
  submitDisabled = false,
  submitLabel = "Save changes",
  loadingLabel = "Saving…",
  hasChanges = true,
  onCancel,
  onSubmit,
  children,
}: UpdateProfileShellProps) {
  const t = useAppTheme();
  const [scale] = useState(() => new Animated.Value(1));

  const blocked = nextLoading || submitDisabled;

  const styles = useThemedStyles((th) => ({
    root: {
      flex: 1,
      backgroundColor: th.colors.background,
    },
    keyboard: {
      flex: 1,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: th.spacing.md,
      paddingTop: th.spacing.sm,
      paddingBottom: th.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },
    headerBack: {
      width: th.ms(40),
      height: th.ms(40),
      alignItems: "center",
      justifyContent: "center",
      borderRadius: th.ms(20),
      backgroundColor: th.colors.surface,
      borderWidth: 1,
      borderColor: th.colors.cardBorder,
    },
    headerCenter: {
      flex: 1,
      alignItems: "center",
      paddingHorizontal: th.spacing.sm,
    },
    headerTitle: {
      textAlign: "center",
      fontFamily: "Poppins_700Bold",
      fontSize: th.fs(16),
      letterSpacing: -0.2,
    },
    headerSubtitle: {
      textAlign: "center",
      marginTop: 2,
    },
    headerSpacer: {
      width: th.ms(40),
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.xl,
      paddingBottom: th.spacing.xxl ?? th.spacing.xl,
    },
    footer: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.md,
      paddingBottom: th.spacing.md,
      borderTopWidth: 1,
      borderTopColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },
    saveButton: {
      height: th.ms(54),
      borderRadius: th.radii.pill,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: th.spacing.sm,
      backgroundColor: th.colors.primary,
      shadowColor: th.colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 6,
    },
    saveButtonDisabled: {
      shadowOpacity: 0,
      elevation: 0,
    },
    saveLabel: {
      fontFamily: "Poppins_700Bold",
      fontSize: th.fs(16),
      color: "#fff",
    },
  }));

  const goBack = useCallback(() => {
    Keyboard.dismiss();
    if (onCancel) {
      onCancel();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  }, [onCancel]);

  const handleCancel = useCallback(() => {
    selectionHaptic();

    if (!hasChanges) {
      goBack();
      return;
    }
    router.replace("/(tabs)/profile");
  }, [goBack, hasChanges]);

  // Android hardware back button follows the same discard rule as the header arrow.
  useEffect(() => {
    if (Platform.OS !== "android") return;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (nextLoading) return true; // ignore back while saving
        handleCancel();
        return true;
      },
    );

    return () => subscription.remove();
  }, [handleCancel, nextLoading]);

  const animateScale = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();

  const label = nextLoading ? loadingLabel : submitLabel;

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.root}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <PressableOpacity
            onPress={handleCancel}
            disabled={nextLoading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            pressedOpacity={0.6}
            style={[styles.headerBack, { opacity: nextLoading ? 0.6 : 1 }]}
          >
            <Ionicons name="arrow-back" size={t.ms(22)} color={t.colors.text} />
          </PressableOpacity>

          <View style={styles.headerCenter}>
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              style={styles.headerTitle}
            >
              {title}
            </AppText>
            {subtitle ? (
              <AppText
                variant="caption"
                color="textMuted"
                numberOfLines={1}
                style={styles.headerSubtitle}
              >
                {subtitle}
              </AppText>
            ) : null}
          </View>

          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          {children}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Animated.View style={{ transform: [{ scale }] }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled: blocked, busy: nextLoading }}
              disabled={blocked}
              onPress={() => {
                if (blocked) return;
                selectionHaptic();
                Keyboard.dismiss();
                onSubmit();
              }}
              onPressIn={() => animateScale(0.97)}
              onPressOut={() => animateScale(1)}
              style={[
                styles.saveButton,
                submitDisabled && !nextLoading
                  ? { opacity: 0.45, ...styles.saveButtonDisabled }
                  : { opacity: nextLoading ? 0.85 : 1 },
              ]}
            >
              {nextLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons
                  name="checkmark-circle-outline"
                  size={t.ms(18)}
                  color="#fff"
                />
              )}
              <AppText style={styles.saveLabel}>{label}</AppText>
            </Pressable>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default UpdateProfileShell;
