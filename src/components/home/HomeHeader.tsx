import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Logo } from "@/components/brand/Logo";
import { IconButton } from "@/components/ui/IconButton";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";

type HomeHeaderProps = {
  onMenuPress: () => void;
  notificationCount?: number;
  onNotificationPress?: () => void;
};

export function HomeHeader({
  onMenuPress,
  notificationCount = 0,
  onNotificationPress,
}: HomeHeaderProps) {
  const { colors, spacing, ms, radii, shadows } = useAppTheme();
  const insets = useSafeAreaInsets();

  const hasNotifications = notificationCount > 0;

  return (
    <View
      style={{
        paddingTop: insets.top,
        paddingBottom: spacing.sm,
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.background,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.cardBorder,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 20,
        elevation: 3,
      }}
    >
      {/* Brand */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            width: ms(44),
            height: ms(44),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Logo size={ms(29)} />
        </View>

        <View style={{ justifyContent: "center" }}>
          <AppText
            style={{
              fontFamily: "Poppins_700Bold",
              fontSize: ms(16),
              lineHeight: ms(21),
              letterSpacing: -0.4,
              color: colors.text,
            }}
          >
            Restart
          </AppText>

          <AppText
            style={{
              fontFamily: "Poppins_500Medium",
              fontSize: ms(10),
              lineHeight: ms(14),
              letterSpacing: 0.7,
              color: colors.textMuted,
            }}
          >
            MATRIMONY
          </AppText>
        </View>
      </View>

      {/* Header actions */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.lg,
        }}
      >
        {/* Notifications */}
        {/* <View style={{ position: "relative" }}>
          <IconButton
            icon="notifications-outline"
            onPress={onNotificationPress}
            accessibilityLabel={
              hasNotifications
                ? `${notificationCount} unread notifications`
                : "Notifications"
            }
            tone="surface"
            shape="rounded"
            size={44}
            iconColor={colors.text}
            style={{
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              ...shadows.sm,
            }}
          />

          {hasNotifications && (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: -ms(2),
                right: -ms(2),
                minWidth: ms(18),
                height: ms(18),
                paddingHorizontal: ms(4),
                borderRadius: radii.pill,
                backgroundColor: colors.primary,
                borderWidth: 2,
                borderColor: colors.background,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(8),
                  lineHeight: ms(11),
                  color: colors.textInverse,
                }}
              >
                {notificationCount > 99 ? "99+" : notificationCount}
              </AppText>
            </View>
          )}
        </View> */}

        {/* Menu */}
        <IconButton
          icon="menu"
          onPress={onMenuPress}
          accessibilityLabel="Open menu"
          tone="primary"
          shape="rounded"
          size={44}
          iconColor={colors.text}
          style={{
            backgroundColor: colors.primary,
            borderWidth: 1,
            borderColor: colors.primary,
            ...shadows.sm,
          }}
        />
      </View>
    </View>
  );
}
