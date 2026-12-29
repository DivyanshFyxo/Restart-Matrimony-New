import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";

/** Where one document is in the verification process. */
export type KycStage = "todo" | "ready" | "review" | "verified" | "rejected";

const STAGE_LABEL: Record<KycStage, string> = {
  todo: "Not started",
  ready: "Ready",
  review: "In review",
  verified: "Verified",
  rejected: "Try again",
};

const REVIEW_COLOR = { light: "#B45309", dark: "#FBBF24" };

function useStageColor(stage: KycStage): string {
  const { colors, isDark } = useAppTheme();
  switch (stage) {
    case "verified":
      return isDark ? colors.success : "#047857";
    case "review":
      return isDark ? REVIEW_COLOR.dark : REVIEW_COLOR.light;
    case "rejected":
      return colors.danger;
    case "ready":
      return colors.primary;
    case "todo":
      return colors.textMuted;
  }
}

// ─── Summary ─────────────────────────────────────────────────────────────────

/** Coral banner with the overall progress. */
export function KycSummary({ stages }: { stages: KycStage[] }) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const verified = stages.filter((stage) => stage === "verified").length;
  const done = verified === stages.length;

  return (
    <View
      style={{
        padding: spacing.xl,
        gap: spacing.lg,
        borderRadius: radii.xl,
        // Deeper than the brand coral, so white text stays readable on it.
        backgroundColor: "#C93A45",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="h2" color="textInverse" accessibilityRole="header">
            {done ? "You're verified" : "Get your verified badge"}
          </AppText>
          <AppText color="textInverse">
            {done
              ? "Members can see that your identity is confirmed."
              : "Confirm your identity so members know you are real."}
          </AppText>
        </View>
        <Ionicons
          name="shield-checkmark"
          size={ms(56)}
          color={colors.textInverse}
        />
      </View>

      <View
        accessible
        accessibilityLabel={`${verified} of ${stages.length} checks verified`}
        style={{ gap: spacing.sm }}
      >
        <View style={{ flexDirection: "row", gap: spacing.xs }}>
          {stages.map((stage, index) => (
            <View
              key={index}
              style={{
                flex: 1,
                height: ms(6),
                borderRadius: radii.pill,
                backgroundColor:
                  stage === "verified"
                    ? "#FFFFFF"
                    : stage === "review"
                      ? "rgba(255,255,255,0.6)"
                      : "rgba(255,255,255,0.25)",
              }}
            />
          ))}
        </View>
        <AppText variant="captionMedium" color="textInverse">
          {verified} of {stages.length} verified
        </AppText>
      </View>
    </View>
  );
}

// ─── Step card ───────────────────────────────────────────────────────────────

type KycStepCardProps = {
  icon: IconName;
  title: string;
  description: string;
  stage: KycStage;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** One document. Tap the header to open or close its form. */
export function KycStepCard({
  icon,
  title,
  description,
  stage,
  open,
  onToggle,
  children,
}: KycStepCardProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const tint = useStageColor(stage);
  const verified = stage === "verified";

  return (
    <View
      style={{
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: open ? colors.primary : colors.cardBorder,
        backgroundColor: colors.card,
      }}
    >
      <PressableOpacity
        onPress={onToggle}
        pressedOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${STAGE_LABEL[stage]}`}
        accessibilityState={{ expanded: open }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          padding: spacing.lg,
        }}
      >
        <View
          style={{
            width: ms(44),
            height: ms(44),
            borderRadius: radii.md,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: verified ? colors.success + "1F" : colors.primarySoft,
          }}
        >
          <Ionicons
            name={verified ? "checkmark" : icon}
            size={ms(22)}
            color={verified ? tint : colors.primary}
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="lead" numberOfLines={1}>
            {title}
          </AppText>
          <AppText
            variant="caption"
            color={stage === "todo" ? "textMuted" : "text"}
            numberOfLines={1}
            style={stage === "todo" ? undefined : { color: tint }}
          >
            {stage === "todo" ? description : STAGE_LABEL[stage]}
          </AppText>
        </View>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={ms(20)}
          color={colors.textMuted}
        />
      </PressableOpacity>

      {open ? (
        <View
          style={{
            gap: spacing.lg,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.lg,
          }}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}

// ─── Photo upload ────────────────────────────────────────────────────────────

type KycUploadProps = {
  label: string;
  uri: string | null;
  uploaded: boolean;
  uploading: boolean;
  disabled: boolean;
  shape?: "document" | "selfie";
  onPress: () => void;
};

/** Photo slot: card-shaped for documents, round for the selfie. */
export function KycUpload({
  label,
  uri,
  uploaded,
  uploading,
  disabled,
  shape = "document",
  onPress,
}: KycUploadProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const selfie = shape === "selfie";
  const failed = Boolean(uri) && !uploaded && !uploading;
  const status = uploading
    ? "Uploading…"
    : uploaded
      ? "Tap to change"
      : failed
        ? "Failed. Tap to retry"
        : "Tap to add";

  return (
    <PressableOpacity
      onPress={onPress}
      disabled={disabled}
      pressedOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${uploaded ? "Uploaded. " : ""}${status}`}
      accessibilityState={{ disabled, busy: uploading }}
      style={{
        flex: selfie ? undefined : 1,
        alignSelf: selfie ? "center" : undefined,
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          width: selfie ? ms(148) : "100%",
          height: selfie ? ms(148) : undefined,
          aspectRatio: selfie ? undefined : 1.5,
          borderRadius: selfie ? ms(74) : radii.lg,
          borderWidth: 1.5,
          borderStyle: uri ? "solid" : "dashed",
          borderColor: failed
            ? colors.danger
            : uploaded
              ? colors.success
              : colors.primary,
          backgroundColor: colors.primarySoft,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {uri ? (
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <Ionicons
            name={selfie ? "person-outline" : "camera-outline"}
            size={ms(selfie ? 48 : 28)}
            color={colors.primary}
          />
        )}
        {uploading ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(12,8,20,0.5)",
              },
            ]}
          >
            <ActivityIndicator color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={{ alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
          {uploaded ? (
            <Ionicons
              name="checkmark-circle"
              size={ms(16)}
              color={colors.success}
            />
          ) : null}
          <AppText variant="bodyMedium">{label}</AppText>
        </View>
        <AppText variant="caption" color={failed ? "danger" : "textMuted"}>
          {status}
        </AppText>
      </View>
    </PressableOpacity>
  );
}

// ─── Notice ──────────────────────────────────────────────────────────────────

type KycNoticeProps = {
  stage: "review" | "verified" | "rejected";
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** Result of a submitted document, with an optional way to send it again. */
export function KycNotice({
  stage,
  message,
  actionLabel,
  onAction,
}: KycNoticeProps) {
  const { spacing, radii, ms } = useAppTheme();
  const tint = useStageColor(stage);
  const icon: IconName =
    stage === "verified"
      ? "checkmark-circle"
      : stage === "review"
        ? "time-outline"
        : "alert-circle";

  return (
    <View
      style={{
        flexDirection: "row",
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.md,
        backgroundColor: tint + "14",
      }}
    >
      <Ionicons name={icon} size={ms(20)} color={tint} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AppText>{message}</AppText>
        {actionLabel && onAction ? (
          <PressableOpacity
            onPress={onAction}
            accessibilityRole="button"
            hitSlop={10}
          >
            <AppText variant="bodyMedium" color="primary">
              {actionLabel}
            </AppText>
          </PressableOpacity>
        ) : null}
      </View>
    </View>
  );
}
