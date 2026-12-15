import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { IconButton, type IconName } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type EditSectionShellProps = {
  title: string;
  subtitle: string;
  icon: IconName;
  /** Accent colour for the section icon. */
  tone?: string;
  children: ReactNode;
  onSave: () => void;
  saving?: boolean;
  saveLabel?: string;
};

/**
 * Shared shell for the standalone edit-profile sections.
 *
 * Unlike the onboarding wizard this is not a numbered step: Back returns to
 * the edit-profile hub, X leaves editing and lands on the profile tab, and the
 * footer saves only the section that is currently open.
 */
export function EditSectionShell({
  title,
  subtitle,
  icon,
  tone,
  children,
  onSave,
  saving = false,
  saveLabel = "Save changes",
}: EditSectionShellProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const accent = tone ?? colors.primary;

  const goBack = () => {
    selectionHaptic();
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  const close = () => {
    selectionHaptic();
    router.dismissTo("/profile");
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
          }}
        >
          <IconButton
            icon="arrow-back"
            tone="ghost"
            size={40}
            accessibilityLabel="Go back to edit profile"
            disabled={saving}
            onPress={goBack}
          />

          <View style={{ flex: 1, alignItems: "center" }}>
            <AppText
              variant="h2"
              align="center"
              style={{ fontWeight: "700", letterSpacing: -0.2 }}
              accessibilityRole="header"
            >
              Edit profile
            </AppText>
          </View>

          <IconButton
            icon="close"
            tone="ghost"
            size={40}
            accessibilityLabel="Close profile editing"
            disabled={saving}
            onPress={close}
          />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xxl,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
              marginBottom: spacing.sm,
            }}
          >
            <View
              style={{
                width: ms(44),
                height: ms(44),
                borderRadius: radii.lg,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: accent + "16",
              }}
            >
              <Ionicons name={icon} size={ms(21)} color={accent} />
            </View>

            <AppText
              variant="h1"
              style={{ flexShrink: 1, fontWeight: "800", letterSpacing: -0.4 }}
              accessibilityRole="header"
            >
              {title}
            </AppText>
          </View>

          <AppText
            variant="body"
            color="textMuted"
            style={{ lineHeight: ms(22), marginBottom: spacing.xl }}
          >
            {subtitle}
          </AppText>

          {children}
        </ScrollView>

        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.cardBorder,
            backgroundColor: colors.background,
          }}
        >
          <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel={saving ? `${saveLabel} in progress` : saveLabel}
            accessibilityState={{ disabled: saving, busy: saving }}
            disabled={saving}
            onPress={() => {
              if (saving) return;
              selectionHaptic();
              onSave();
            }}
            pressedOpacity={0.86}
            style={{
              height: ms(54),
              borderRadius: radii.pill,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.sm,
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.24,
              shadowRadius: 12,
              elevation: 5,
              opacity: saving ? 0.85 : 1,
            }}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.textInverse} />
            ) : (
              <Ionicons
                name="checkmark-circle"
                size={ms(20)}
                color={colors.textInverse}
              />
            )}
            <AppText
              variant="bodyMedium"
              color="textInverse"
              style={{ fontWeight: "700", fontSize: ms(16) }}
            >
              {saving ? "Saving..." : saveLabel}
            </AppText>
          </PressableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
