import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { memo, type ReactNode, useCallback } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import {
  useSavedProfiles,
  useUnsaveProfile,
} from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { navigateBack } from "@/utils/navigation";
import { notify } from "@/utils/notify";

const PHOTO_WIDTH = 104;
const CARD_MIN_HEIGHT = 148;
const BRAND = "#FD595C";

export default function SavedProfilesScreen() {
  const { colors, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const savedQuery = useSavedProfiles();
  const unsaveMutation = useUnsaveProfile();
  const profiles = savedQuery.data ?? [];

  const openProfile = useCallback((id: string) => {
    selectionHaptic();
    router.push({ pathname: "/screen/profile/[id]", params: { id } });
  }, []);

  const openChat = useCallback((id: string) => {
    selectionHaptic();
    router.push({ pathname: "/chat/[id]", params: { id } });
  }, []);

  const confirmUnsave = useCallback(
    (item: ProfileSummary) => {
      selectionHaptic();
      Alert.alert(
        "Remove from saved?",
        `${item.name} will be removed from your saved profiles.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: () =>
              unsaveMutation.mutate(item.id, {
                onError: () =>
                  notify("Couldn't remove profile", "Please try again."),
              }),
          },
        ],
      );
    },
    [unsaveMutation],
  );

  const removingId = unsaveMutation.isPending
    ? unsaveMutation.variables
    : undefined;

  const renderItem = useCallback(
    ({ item, index }: { item: ProfileSummary; index: number }) => (
      <SavedCard
        item={item}
        index={index}
        removing={removingId === item.id}
        onPress={openProfile}
        onMessage={openChat}
        onUnsave={confirmUnsave}
      />
    ),
    [removingId, openProfile, openChat, confirmUnsave],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Saved Profiles"
        subtitle={
          profiles.length > 0
            ? `${profiles.length} saved ${profiles.length === 1 ? "profile" : "profiles"}`
            : undefined
        }
        onBack={() => navigateBack(router)}
      />

      {savedQuery.isPending ? (
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            gap: spacing.md,
          }}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </View>
      ) : savedQuery.isError && profiles.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load saved profiles"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void savedQuery.refetch()}
        />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon="bookmark-outline"
          title="No saved profiles yet"
          message="Tap the bookmark icon on any profile to save them here."
          actionLabel="Discover matches"
          onAction={() => router.replace("/(tabs)/home")}
        />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={savedQuery.isRefetching}
              onRefresh={() => void savedQuery.refetch()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          windowSize={7}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: insets.bottom + 96,
            gap: spacing.md,
          }}
        />
      )}
    </View>
  );
}

// ─── Header ──────────────────────────────────────────────────────────────────

function ScreenHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
}) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.sm,
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.background,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.cardBorder,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
      }}
    >
      {/* Layout lives in the inner View so it is never lost on the Pressable. */}
      <Pressable
        onPress={onBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <View
          style={{
            width: ms(38),
            height: ms(38),
            borderRadius: ms(19),
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <Ionicons name="arrow-back" size={ms(20)} color={colors.text} />
        </View>
      </Pressable>

      <View style={{ flex: 1 }}>
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          style={{
            fontFamily: "Poppins_700Bold",
            fontSize: ms(19),
            color: colors.text,
            lineHeight: ms(26),
          }}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            numberOfLines={1}
            style={{ fontSize: ms(12), color: colors.textMuted }}
          >
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function CardSkeleton() {
  const { colors, spacing, ms, radii } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: colors.card,
        borderRadius: radii.xl,
        overflow: "hidden",
        minHeight: ms(CARD_MIN_HEIGHT),
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.cardBorder,
      }}
    >
      <Skeleton
        width={ms(PHOTO_WIDTH)}
        height={ms(CARD_MIN_HEIGHT)}
        radius={0}
      />
      <View
        style={{
          flex: 1,
          padding: spacing.md,
          gap: spacing.sm,
          justifyContent: "center",
        }}
      >
        <Skeleton width="55%" height={16} />
        <Skeleton width="75%" height={12} />
        <Skeleton width="50%" height={12} />
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Skeleton width={ms(56)} height={22} radius={11} />
          <Skeleton width={ms(64)} height={22} radius={11} />
        </View>
      </View>
    </View>
  );
}

// ─── Small parts ──────────────────────────────────────────────────────────────

function Chip({ label }: { label: string }) {
  const { colors, ms, radii } = useAppTheme();

  return (
    <View
      style={{
        paddingHorizontal: ms(9),
        paddingVertical: ms(3),
        borderRadius: radii.pill,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.cardBorder,
      }}
    >
      <AppText
        numberOfLines={1}
        style={{
          fontSize: ms(10.5),
          lineHeight: ms(15),
          fontFamily: "Poppins_500Medium",
          color: colors.textMuted,
        }}
      >
        {label}
      </AppText>
    </View>
  );
}

function InfoLine({
  icon,
  text,
  strong,
}: {
  icon: "briefcase-outline" | "location-outline";
  text: string;
  strong?: boolean;
}) {
  const { colors, ms } = useAppTheme();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Ionicons name={icon} size={ms(13)} color={colors.primary} />
      <AppText
        numberOfLines={1}
        style={{
          flex: 1,
          fontSize: ms(12),
          lineHeight: ms(17),
          color: strong ? colors.text : colors.textMuted,
          fontFamily: strong ? "Poppins_500Medium" : "Poppins_400Regular",
        }}
      >
        {text}
      </AppText>
    </View>
  );
}

/** Pill or circle button: layout stays in the child View, the Pressable only fades. */
function ActionTap({
  label,
  onPress,
  disabled,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      {children}
    </Pressable>
  );
}

// ─── Saved card ───────────────────────────────────────────────────────────────

type SavedCardProps = {
  item: ProfileSummary;
  index: number;
  removing: boolean;
  onPress: (id: string) => void;
  onMessage: (id: string) => void;
  onUnsave: (item: ProfileSummary) => void;
};

const SavedCard = memo(function SavedCard({
  item,
  index,
  removing,
  onPress,
  onMessage,
  onUnsave,
}: SavedCardProps) {
  const { colors, spacing, ms, radii, isDark } = useAppTheme();

  // Quick eased press feedback, no bounce.
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const isVerified = item.kycStatus === "verified";
  const chips = [
    item.religion,
    item.maritalStatus ? titleCase(item.maritalStatus) : null,
    item.height ? `${item.height} cm` : null,
  ].filter((value): value is string => Boolean(value));

  const summary = [
    item.name,
    item.age != null ? `${item.age} years old` : null,
    item.occupation,
    item.city,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Animated.View
      entering={FadeIn.duration(280)
        .delay(Math.min(index, 6) * 50)
        .easing(Easing.out(Easing.cubic))}
      style={{ opacity: removing ? 0.5 : 1 }}
    >
      <Pressable
        onPress={() => onPress(item.id)}
        disabled={removing}
        onPressIn={() =>
          scale.set(
            withTiming(0.985, {
              duration: 110,
              easing: Easing.out(Easing.quad),
            }),
          )
        }
        onPressOut={() =>
          scale.set(
            withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }),
          )
        }
        accessibilityRole="button"
        accessibilityLabel={`Open profile of ${summary}`}
      >
        {/* Shadow wrapper (no overflow clipping, so the shadow stays visible) */}
        <Animated.View
          style={[
            {
              borderRadius: radii.xl,
              backgroundColor: colors.card,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: isDark ? 0.3 : 0.08,
              shadowRadius: 14,
              elevation: 4,
            },
            pressStyle,
          ]}
        >
          {/* Clipping layer */}
          <View
            style={{
              flexDirection: "row",
              minHeight: ms(CARD_MIN_HEIGHT),
              borderRadius: radii.xl,
              overflow: "hidden",
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.cardBorder,
            }}
          >
            {/* ── Photo column ── */}
            <View style={{ width: ms(PHOTO_WIDTH) }}>
              {item.profilePhoto ? (
                <Image
                  source={{ uri: item.profilePhoto }}
                  contentFit="cover"
                  style={StyleSheet.absoluteFill}
                  recyclingKey={item.id}
                  transition={200}
                  cachePolicy="memory-disk"
                />
              ) : (
                <LinearGradient
                  colors={["#FFD6D6", BRAND]}
                  style={{
                    ...StyleSheet.absoluteFillObject,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="person" size={ms(38)} color="#fff" />
                </LinearGradient>
              )}

              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.45)"]}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: ms(56),
                }}
                pointerEvents="none"
              />

              {item.matchPercent != null ? (
                <View
                  style={{
                    position: "absolute",
                    bottom: ms(8),
                    left: 0,
                    right: 0,
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 3,
                      backgroundColor: BRAND,
                      borderRadius: radii.pill,
                      paddingHorizontal: ms(8),
                      paddingVertical: 3,
                    }}
                  >
                    <Ionicons name="heart" size={ms(9)} color="#fff" />
                    <AppText
                      style={{
                        fontSize: ms(10),
                        lineHeight: ms(14),
                        fontFamily: "Poppins_700Bold",
                        color: "#fff",
                      }}
                    >
                      {item.matchPercent}% match
                    </AppText>
                  </View>
                </View>
              ) : null}

              {item.isOnline ? (
                <View
                  accessibilityLabel="Online"
                  style={{
                    position: "absolute",
                    top: ms(8),
                    left: ms(8),
                    width: ms(11),
                    height: ms(11),
                    borderRadius: ms(6),
                    backgroundColor: "#22C55E",
                    borderWidth: 2,
                    borderColor: "#fff",
                  }}
                />
              ) : null}
            </View>

            {/* ── Info column ── */}
            <View
              style={{
                flex: 1,
                paddingTop: spacing.md,
                paddingBottom: spacing.sm,
                paddingHorizontal: spacing.md,
                justifyContent: "space-between",
                gap: spacing.sm,
              }}
            >
              <View style={{ gap: ms(4) }}>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
                >
                  <AppText
                    numberOfLines={1}
                    style={{
                      flexShrink: 1,
                      fontFamily: "Poppins_700Bold",
                      fontSize: ms(16),
                      lineHeight: ms(22),
                      color: colors.text,
                    }}
                  >
                    {item.name}
                    {item.age != null ? `, ${item.age}` : ""}
                  </AppText>
                  {isVerified ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={ms(16)}
                      color="#22C55E"
                      accessibilityLabel="Verified"
                    />
                  ) : null}
                </View>

                {item.occupation ? (
                  <InfoLine
                    icon="briefcase-outline"
                    text={item.occupation}
                    strong
                  />
                ) : null}
                {item.city ? (
                  <InfoLine icon="location-outline" text={item.city} />
                ) : null}

                {chips.length > 0 ? (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 6,
                      marginTop: ms(4),
                    }}
                  >
                    {chips.map((chip) => (
                      <Chip key={chip} label={chip} />
                    ))}
                  </View>
                ) : null}
              </View>

              {/* Actions */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                }}
              >
                <View style={{ flex: 1 }}>
                  <ActionTap
                    label={`Message ${item.name}`}
                    onPress={() => onMessage(item.id)}
                    disabled={removing}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        height: ms(38),
                        borderRadius: radii.pill,
                        backgroundColor: BRAND,
                        shadowColor: BRAND,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.28,
                        shadowRadius: 6,
                        elevation: 3,
                      }}
                    >
                      <Ionicons
                        name="chatbubble-ellipses"
                        size={ms(14)}
                        color="#fff"
                      />
                      <AppText
                        style={{
                          fontSize: ms(12.5),
                          lineHeight: ms(18),
                          fontFamily: "Poppins_600SemiBold",
                          color: "#fff",
                        }}
                      >
                        Message
                      </AppText>
                    </View>
                  </ActionTap>
                </View>

                <ActionTap
                  label={`Remove ${item.name} from saved`}
                  onPress={() => onUnsave(item)}
                  disabled={removing}
                >
                  <View
                    style={{
                      width: ms(38),
                      height: ms(38),
                      borderRadius: ms(19),
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: BRAND + "14",
                      borderWidth: 1.5,
                      borderColor: BRAND + "55",
                    }}
                  >
                    <Ionicons name="bookmark" size={ms(16)} color={BRAND} />
                  </View>
                </ActionTap>
              </View>
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
