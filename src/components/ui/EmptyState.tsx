import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";

import { useAppTheme } from "@/theme/useAppTheme";

import { AppIcon, type AppIconName } from "./AppIcon";
import { AppText } from "./AppText";
import { Button } from "./Button";
import type { IconName } from "./IconButton";

type EmptyStateProps = {
  icon?: IconName;
  /** Drawn icon (AppIcon) instead of `icon`. */
  appIcon?: AppIconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  loading?: boolean;
  compact?: boolean;
  /** Takes the free space of the screen and centers the content in it. */
  fill?: boolean;
};

/** Shared empty / error placeholder with an optional retry or call-to-action. */
export function EmptyState({
  icon,
  appIcon,
  title,
  message,
  actionLabel,
  onAction,
  loading,
  compact = false,
  fill = false,
}: EmptyStateProps) {
  const { colors, spacing, ms, shadows, insets } = useAppTheme();
  const iconFrame = compact ? ms(56) : ms(74);
  const outerFrame = compact ? ms(84) : ms(112);

  const content = (
    <View
      style={{
        width: "100%",
        maxWidth: ms(420),
        alignSelf: "center",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: compact ? spacing.lg : spacing.xl,
        paddingVertical: compact ? spacing.lg : spacing.xxl,
        gap: spacing.sm,
      }}
    >
      {/* Decorative icon area */}
      <View
        style={{
          width: outerFrame,
          height: outerFrame,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing.xs,
        }}
      >
        <View
          style={{
            position: "absolute",
            width: outerFrame,
            height: outerFrame,
            borderRadius: outerFrame / 2,
            backgroundColor: colors.primarySoft,
            opacity: 0.55,
          }}
        />
        <View
          style={{
            position: "absolute",
            width: outerFrame * 0.72,
            height: outerFrame * 0.72,
            borderRadius: (outerFrame * 0.72) / 2,
            backgroundColor: colors.primarySoft,
            opacity: 0.9,
          }}
        />
        <View
          style={{
            width: iconFrame,
            height: iconFrame,
            borderRadius: iconFrame / 2,
            backgroundColor: colors.card,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: colors.primary + "1F",
            ...shadows.sm,
          }}
        >
          {appIcon ? (
            <AppIcon name={appIcon} size={compact ? ms(28) : ms(36)} />
          ) : icon ? (
            <Ionicons
              name={icon}
              size={compact ? ms(26) : ms(32)}
              color={colors.primary}
            />
          ) : null}
        </View>
        {!compact ? (
          <View
            style={{
              position: "absolute",
              top: ms(6),
              right: ms(8),
              width: ms(10),
              height: ms(10),
              borderRadius: ms(5),
              backgroundColor: colors.primary,
              opacity: 0.18,
            }}
          />
        ) : null}
        {!compact ? (
          <View
            style={{
              position: "absolute",
              bottom: ms(10),
              left: ms(6),
              width: ms(6),
              height: ms(6),
              borderRadius: ms(3),
              backgroundColor: colors.accent,
              opacity: 0.25,
            }}
          />
        ) : null}
      </View>

      <AppText
        variant={compact ? "bodyMedium" : "h3"}
        align="center"
        style={{ maxWidth: ms(300) }}
      >
        {title}
      </AppText>

      {message ? (
        <AppText
          color="textMuted"
          align="center"
          style={{ maxWidth: ms(300), lineHeight: ms(20) }}
        >
          {message}
        </AppText>
      ) : null}

      {actionLabel && onAction ? (
        <View
          style={{
            marginTop: spacing.md,
            minWidth: ms(170),
            maxWidth: ms(260),
            width: "100%",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Button
            title={actionLabel}
            size="md"
            onPress={onAction}
            loading={loading}
          />
        </View>
      ) : null}
    </View>
  );

  if (!fill) return content;
  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        alignItems: "center",
        justifyContent: "center",
        paddingBottom: insets.bottom,
      }}
    >
      {content}
    </View>
  );
}
