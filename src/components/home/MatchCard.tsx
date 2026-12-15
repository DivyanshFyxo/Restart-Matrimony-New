import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import type { ProfileSummary } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";
import { interestCardState } from "@/utils/interest";
import { profileImageSource } from "@/utils/image";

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

  const interestBg =
    sending || interestState === "none"
      ? colors.accent
      : interestReceived
        ? colors.primarySoft
        : colors.primary;

  const photoH = Math.round(width * 1.3);
  const actionSize = Math.max(ms(40), 40);
  const frame = featured ? ms(4) : 0;
  const footerH = featured ? ms(34) : 0;
  const cardH = photoH + footerH + frame * 2;
  const hasScore = profile.matchPercent !== undefined;

  // The action button is positioned against the whole card, so on the featured
  // card it must clear the footer; the name lives inside the photo area.
  const actionBottom = frame + spacing.sm + (featured ? footerH : 0);
  const insetLeft = frame + spacing.sm;

  const meta = [
    profile.age ? `${profile.age} Yr` : null,
    profile.city ?? profile.profession ?? null,
  ]
    .filter(Boolean)
    .join(" | ");

  return (
    <View style={{ width }}>
      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ""}${hasScore ? `, ${profile.matchPercent}% match` : ""}`}
        style={{ width, height: cardH, borderRadius: radii.xl }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: radii.lg,
            borderWidth: frame,
            borderColor: colors.primary,
            overflow: "hidden",
            backgroundColor: colors.skeleton,
          }}
        >
          {/* Photo */}
          <View style={{ height: photoH, backgroundColor: colors.skeleton }}>
            <Image
              source={profileImageSource(profile.photo, profile.gender)}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={250}
              recyclingKey={profile.id}
            />

            {/* Cinematic gradient so the name stays readable */}
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.18)", "rgba(0,0,0,0.82)"]}
              locations={[0.35, 0.58, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            {/* Bottom: name, age and city */}
            <View
              style={{
                position: "absolute",
                left: insetLeft,
                right: actionSize + spacing.md + spacing.xs + frame,
                bottom: spacing.sm,
                gap: 1,
              }}
            >
              <AppText
                style={{
                  fontFamily: "Poppins_700Bold",
                  fontSize: ms(17),
                  lineHeight: ms(23),
                  color: "#fff",
                }}
                numberOfLines={1}
              >
                {profile.name}
                {profile.age ? `, ${profile.age}` : ""}
              </AppText>
              {meta ? (
                <AppText
                  style={{
                    fontFamily: "Poppins_400Regular",
                    fontSize: ms(12),
                    lineHeight: ms(17),
                    color: "rgba(255,255,255,0.82)",
                  }}
                  numberOfLines={1}
                >
                  {meta}
                </AppText>
              ) : null}
            </View>
          </View>

          {/* Featured footer */}
          {featured && (
            <View
              style={{
                height: footerH,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.primary,
              }}
            >
              <AppText
                style={{
                  fontFamily: "Poppins_700Bold",
                  fontSize: ms(13),
                  lineHeight: ms(18),
                  color: "#fff",
                  letterSpacing: 1.2,
                }}
              >
                PERFECT MATCH
              </AppText>
            </View>
          )}
        </View>
      </PressableScale>

      {/* Match score tab — coral, centred on the top edge */}
      {hasScore && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            alignItems: "center",
          }}
        >
          <View
            style={{
              minWidth: width * 0.55,
              alignItems: "center",
              backgroundColor: colors.primary,
              paddingHorizontal: ms(12),
              paddingVertical: ms(2),
              borderBottomLeftRadius: ms(9),
              borderBottomRightRadius: ms(9),
            }}
          >
            <AppText
              style={{
                fontFamily: "Poppins_600SemiBold",
                fontSize: ms(12),
                lineHeight: ms(16),
                color: "#fff",
              }}
            >
              {profile.matchPercent}% Match
            </AppText>
          </View>
        </View>
      )}

      {/* Send interest — purple circle, bottom right (sibling of the card pressable).
          Filled coral plane once sent, soft mail icon when they sent first. */}
      <PressableOpacity
        onPress={() => void handleSendInterest()}
        disabled={interestDisabled}
        accessibilityState={{ disabled: interestDisabled, busy: sending }}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={interestLabel}
        pressedOpacity={1}
        pressedScale={0.9}
        style={{
          position: "absolute",
          right: frame + spacing.sm,
          bottom: actionBottom,
          width: actionSize,
          height: actionSize,
          borderRadius: actionSize / 2,
          backgroundColor: interestBg,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: interestBg,
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: interestReceived ? 0.15 : 0.4,
          shadowRadius: 6,
          elevation: 5,
        }}
      >
        {sending ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : interestReceived ? (
          <Ionicons name="mail-outline" size={ms(19)} color={colors.primary} />
        ) : interestSent ? (
          <Ionicons name="paper-plane" size={ms(19)} color="#fff" />
        ) : (
          <Ionicons name="paper-plane-outline" size={ms(19)} color="#fff" />
        )}
      </PressableOpacity>
    </View>
  );
}
