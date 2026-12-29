import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import type { ProfileSummary } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";
import { interestCardState } from "@/utils/interest";
import { profileImageSource } from "@/utils/image";

/** Shared with the loading placeholder, so nothing jumps when photos arrive. */
export const MATCH_PHOTO_RATIO = 1.2;
export const MATCH_CARD_PADDING = 6;
export const MATCH_ACTION_HEIGHT = 40;

type MatchCardProps = {
  profile: ProfileSummary;
  width: number;
  featured?: boolean;
  onPress: (profile: ProfileSummary) => void;
  onSendInterest: (profile: ProfileSummary) => Promise<boolean>;
};

export function MatchCard({
  profile,
  width,
  featured = false,
  onPress,
  onSendInterest,
}: MatchCardProps) {
  const { colors, radii, spacing, ms } = useAppTheme();
  const [sentLocally, setSentLocally] = useState(false);
  const [sending, setSending] = useState(false);

  const serverState = interestCardState(profile.interestStatus);
  const interestState =
    sentLocally && serverState !== "received" ? "sent" : serverState;
  const interestSent = interestState === "sent" || interestState === "accepted";
  const interestReceived = interestState === "received";
  const interestDisabled = sending || interestSent || interestReceived;

  const handleSendInterest = async () => {
    if (interestDisabled) return;
    setSending(true);
    try {
      if (await onSendInterest(profile)) setSentLocally(true);
    } finally {
      setSending(false);
    }
  };

  const interestLabel = sending
    ? `Sending interest to ${profile.name}`
    : interestSent
      ? `Interest sent to ${profile.name}`
      : interestReceived
        ? `Interest received from ${profile.name}`
        : `Send interest to ${profile.name}`;

  const actionText = sending
    ? "Sending"
    : interestState === "accepted"
      ? "Accepted"
      : interestSent
        ? "Interest sent"
        : interestReceived
          ? "Likes you"
          : "Send interest";

  const photoH = Math.round(width * MATCH_PHOTO_RATIO);
  const hasScore = profile.matchPercent !== undefined;
  const meta = [profile.age, profile.city ?? profile.profession]
    .filter(Boolean)
    .join(" \u00B7 ");
  const pill = {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    paddingHorizontal: ms(9),
    paddingVertical: ms(3),
    borderRadius: radii.pill,
  } as const;

  return (
    <View
      style={{
        width,
        padding: MATCH_CARD_PADDING,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: featured ? colors.primary : colors.cardBorder,
        backgroundColor: colors.card,
      }}
    >
      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ""}${hasScore ? `, ${profile.matchPercent}% match` : ""}`}
        style={{
          height: photoH,
          borderRadius: radii.xl - MATCH_CARD_PADDING,
          overflow: "hidden",
          backgroundColor: colors.skeleton,
        }}
      >
        <Image
          source={profileImageSource(profile.photo, profile.gender)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top center"
          transition={250}
          recyclingKey={profile.id}
        />
        {/* Keeps the name readable on bright photos */}
        <LinearGradient
          colors={["transparent", "rgba(19,15,26,0.85)"]}
          locations={[0.5, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {hasScore ? (
          <View
            style={[
              pill,
              {
                position: "absolute",
                top: spacing.sm,
                left: spacing.sm,
                backgroundColor: featured ? colors.primary : "#fff",
              },
            ]}
          >
            <Ionicons
              name="heart"
              size={ms(11)}
              color={featured ? "#fff" : colors.primary}
            />
            <AppText
              variant="captionMedium"
              maxFontSizeMultiplier={1.2}
              style={{ color: featured ? "#fff" : "#1A1A1A" }}
            >
              {profile.matchPercent}%{featured ? " Perfect match" : " match"}
            </AppText>
          </View>
        ) : null}

        <View
          style={{
            position: "absolute",
            left: spacing.md,
            right: spacing.md,
            bottom: spacing.sm,
          }}
        >
          <AppText
            variant="lead"
            numberOfLines={1}
            style={{ color: "#fff", fontFamily: "Poppins_600SemiBold" }}
          >
            {profile.name}
          </AppText>
          {meta ? (
            <AppText variant="caption" color="textInverse" numberOfLines={1}>
              {meta}
            </AppText>
          ) : null}
        </View>
      </PressableScale>

      {/* Someone who already sent an interest is answered on their profile. */}
      <PressableOpacity
        onPress={() =>
          interestReceived ? onPress(profile) : void handleSendInterest()
        }
        disabled={sending || interestSent}
        accessibilityState={{ disabled: sending || interestSent, busy: sending }}
        accessibilityRole="button"
        accessibilityLabel={interestLabel}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.xs,
          height: ms(MATCH_ACTION_HEIGHT),
          marginTop: MATCH_CARD_PADDING,
          borderRadius: radii.xl - MATCH_CARD_PADDING,
          backgroundColor: interestSent
            ? colors.skeleton
            : interestReceived
              ? colors.accentSoft
              : colors.primarySoft,
        }}
      >
        {sending ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <AppIcon
            name={
              interestReceived ? "letter" : interestSent ? "heart" : "plane"
            }
            size={ms(18)}
          />
        )}
        <AppText
          variant="label"
          numberOfLines={1}
          maxFontSizeMultiplier={1.15}
        >
          {actionText}
        </AppText>
      </PressableOpacity>
    </View>
  );
}
