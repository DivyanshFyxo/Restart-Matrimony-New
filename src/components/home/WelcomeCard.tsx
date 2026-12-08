import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import type { HomeUser } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";
import { toImageSource } from "@/utils/image";

type WelcomeCardProps = {
  user: HomeUser;
  matchCount: number;
  interactionCount: number;
  onEdit: () => void;
  onFavorites: () => void;
  onShareProfile: () => void;
};

export function WelcomeCard({
  user,
  onEdit,
  onFavorites,
  onShareProfile,
}: WelcomeCardProps) {
  const { colors, spacing, ms, isDark } = useAppTheme();

  const displayName = user.name?.trim() || "there";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const actionColor = colors.primary;
  const cardBg = isDark ? colors.card : colors.surface;

  return (
    <View
      style={{
        marginHorizontal: spacing.lg,
        borderRadius: ms(28),
        backgroundColor: cardBg,
        padding: spacing.lg,
        gap: spacing.md,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.2 : 0.05,
        shadowRadius: 12,
        elevation: 2,
      }}
    >
      {/* ─── TOP: Avatar & Edit Button ─── */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: spacing.md,
        }}
      >
        {/* Avatar with soft shadow */}
        <View
          style={{
            width: ms(68),
            height: ms(68),
            borderRadius: ms(34),
            backgroundColor: colors.card,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            shadowColor: colors.shadow,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 6,
            elevation: 2,
          }}
        >
          {user.avatar ? (
            <Image
              source={toImageSource(user.avatar)}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={150}
              recyclingKey="welcome-avatar"
            />
          ) : (
            <AppText
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(26),
                color: colors.primary,
              }}
            >
              {initials}
            </AppText>
          )}
        </View>

        {/* Text Content */}
        <View style={{ flex: 1, minWidth: 0, paddingTop: ms(2) }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <AppText
                style={{
                  fontFamily: "Poppins_700Bold",
                  fontSize: ms(20),
                  lineHeight: ms(26),
                  color: colors.text,
                  letterSpacing: -0.3,
                }}
                numberOfLines={1}
              >
                Welcome!
              </AppText>

              <AppText
                style={{
                  fontFamily: "Poppins_500Medium",
                  fontSize: ms(15),
                  lineHeight: ms(22),
                  color: colors.textMuted,
                  letterSpacing: -0.2,
                }}
                numberOfLines={1}
              >
                {displayName}
              </AppText>
            </View>

            {/* Edit Button (Fixed Icon: create-outline) */}
            <Pressable
              onPress={onEdit}
              accessibilityRole="button"
              accessibilityLabel="Edit profile"
              hitSlop={8}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: ms(14),
                paddingVertical: ms(9),
                borderRadius: ms(14), // Slightly squared but soft
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                opacity: pressed ? 0.8 : 1,
                shadowColor: colors.shadow,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: isDark ? 0.16 : 0.05,
                shadowRadius: 4,
                elevation: 1,
              })}
            >
              <Ionicons name="create-outline" size={ms(16)} color={colors.text} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* ─── MIDDLE: Bio Text ─── */}
      <AppText
        style={{
          fontFamily: "Poppins_400Regular",
          fontSize: ms(12),
          lineHeight: ms(18),
          color: colors.textMuted,
          marginTop: spacing.xs,
        }}
        numberOfLines={3}
      >
        {user.bio || "Add a short bio to help people know you better."}
      </AppText>

      {/* ─── BOTTOM: Divider & Actions ─── */}
      <View style={{ gap: spacing.md, marginTop: spacing.xs }}>
        {/* Divider Line */}
        <View
          style={{
            height: 1,
            backgroundColor: colors.cardBorder,
            width: "100%",
          }}
        />

        {/* Action Buttons (Fixed Icons: heart, share-social) */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "flex-end", // Right aligned
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <Pressable
            onPress={onFavorites}
            accessibilityRole="button"
            accessibilityLabel="Open favorites"
            style={{
              width: ms(42),
              height: ms(42),
              borderRadius: ms(26),
              backgroundColor: actionColor,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: actionColor,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            <Ionicons name="heart" size={ms(20)} color={colors.textInverse} />
          </Pressable>

          <Pressable
            onPress={onShareProfile}
            accessibilityRole="button"
            accessibilityLabel="Share profile"
            style={{
              width: ms(42),
              height: ms(42),
              borderRadius: ms(26),
              backgroundColor: actionColor,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: actionColor,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            <Ionicons name="share-social" size={ms(18)} color={colors.textInverse} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
