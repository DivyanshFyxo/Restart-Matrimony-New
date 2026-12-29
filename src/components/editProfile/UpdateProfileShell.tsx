import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { IconButton } from "@/components/ui/IconButton";
import type { IconName } from "@/components/ui/IconButton";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type UpdateProfileShellProps = {
  title?: string;
  /** Optional line under the title, e.g. "Step 2 of 4". */
  subtitle?: string;
  /** Icon next to the heading. */
  icon?: IconName;
  /** Large title shown above the fields. */
  heading?: string;
  /** Friendly helper text under the heading. */
  description?: string;
  /** Shows a spinner on the save button and blocks double taps. */
  nextLoading?: boolean;
  /** Disables the save button (e.g. while the form is invalid). */
  submitDisabled?: boolean;
  /** Hides the save bar, e.g. while there is nothing to save. */
  hideFooter?: boolean;
  /** Label of the main button. */
  submitLabel?: string;
  /** Label shown while `nextLoading` is true. */
  loadingLabel?: string;
  /** When false, going back skips the "Discard changes?" prompt. Defaults to true. */
  hasChanges?: boolean;
  onCancel?: () => void;
  /** Zero-based index of the current step. Enables the progress bar and Back button. */
  step?: number;
  /** Total number of steps. Progress bar is hidden when omitted or <= 1. */
  totalSteps?: number;
  /** Called by the header arrow, hardware back and footer Back while step > 0. */
  onStepBack?: () => void;
  onSubmit: () => void;
  children: ReactNode;
};

export function UpdateProfileShell({
  title = "Update profile",
  subtitle,
  icon,
  heading,
  description,
  nextLoading = false,
  submitDisabled = false,
  hideFooter = false,
  submitLabel = "Save changes",
  loadingLabel = "Saving…",
  hasChanges = true,
  onCancel,
  step = 0,
  totalSteps = 1,
  onStepBack,
  onSubmit,
  children,
}: UpdateProfileShellProps) {
  const t = useAppTheme();
  const [scale] = useState(() => new Animated.Value(1));

  const blocked = nextLoading || submitDisabled;
  const isStepped = totalSteps > 1;
  const canStepBack = isStepped && step > 0 && Boolean(onStepBack);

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
      width: th.ms(44),
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.lg,
      paddingBottom: th.spacing.xxl,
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
    intro: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.md,
      marginBottom: th.spacing.lg,
    },
    introIcon: {
      width: th.ms(44),
      height: th.ms(44),
      borderRadius: th.radii.lg,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: th.colors.primarySoft,
    },
    progressTrack: {
      height: 4,
      backgroundColor: th.colors.cardBorder,
    },
    progressFill: {
      height: 4,
      backgroundColor: th.colors.primary,
    },
    footerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm,
    },
    backButton: {
      height: th.ms(54),
      paddingHorizontal: th.spacing.lg,
      borderRadius: th.radii.pill,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: th.colors.surface,
      borderWidth: 1,
      borderColor: th.colors.cardBorder,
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

    if (canStepBack) {
      Keyboard.dismiss();
      onStepBack?.();
      return;
    }

    if (!hasChanges) {
      goBack();
      return;
    }
    Alert.alert("Discard changes?", "Your changes have not been saved.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: goBack },
    ]);
  }, [canStepBack, goBack, hasChanges, onStepBack]);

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
    <SafeAreaView
      edges={hideFooter ? ["top"] : ["top", "bottom"]}
      style={styles.root}
    >
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior="padding"
      >
        {/* Header */}
        <View style={styles.header}>
          <IconButton
            icon="chevron-back"
            accessibilityLabel="Go back"
            disabled={nextLoading}
            onPress={handleCancel}
          />

          <View style={styles.headerCenter}>
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              style={styles.headerTitle}
            >
              {title}
            </AppText>
            {subtitle || isStepped ? (
              <AppText
                variant="caption"
                color="textMuted"
                numberOfLines={1}
                style={styles.headerSubtitle}
              >
                {isStepped
                  ? `Step ${step + 1} of ${totalSteps}${subtitle ? ` · ${subtitle}` : ""}`
                  : subtitle}
              </AppText>
            ) : null}
          </View>

          <View style={styles.headerSpacer} />
        </View>

        {isStepped ? (
          <View
            style={styles.progressTrack}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 1, max: totalSteps, now: step + 1 }}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${((step + 1) / totalSteps) * 100}%` },
              ]}
            />
          </View>
        ) : null}

        {/* Content */}
        <ScrollView
          key={step} // a new step starts at the top
          style={{ flex: 1, backgroundColor: t.colors.surface }}
          contentContainerStyle={[
            styles.scrollContent,
            hideFooter && { paddingBottom: t.spacing.xxl + t.insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          {heading ? (
            <View style={styles.intro}>
              {icon ? (
                <View style={styles.introIcon}>
                  <Ionicons name={icon} size={t.ms(21)} color={t.colors.primary} />
                </View>
              ) : null}
              <View style={{ flex: 1 }}>
                <AppText variant="h2" accessibilityRole="header">
                  {heading}
                </AppText>
                {description ? (
                  <AppText variant="caption" color="textMuted">
                    {description}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}
          {children}
        </ScrollView>

        {/* Footer */}
        {hideFooter ? null : (
          <View style={[styles.footer, styles.footerRow]}>
            {canStepBack ? (
              <PressableOpacity
                onPress={handleCancel}
                disabled={nextLoading}
                accessibilityRole="button"
                accessibilityLabel="Previous step"
                style={styles.backButton}
              >
                <AppText style={{ fontFamily: "Poppins_600SemiBold" }}>
                  Back
                </AppText>
              </PressableOpacity>
            ) : null}
            <Animated.View style={{ flex: 1, transform: [{ scale }] }}>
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
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default UpdateProfileShell;
