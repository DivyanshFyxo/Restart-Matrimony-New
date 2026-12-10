import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";

export type ProfileHeroProps = {
  name: string;
  age?: number;
  location?: string;
  occupation?: string;
  maritalStatus?: string;
  /** 0–100 profile completion, shown as a pill. */
  completion: number;
  kycVerified: boolean;
  photos: string[];
  /** Fallback gradient when the member has no photos yet. */
  coverGradient: [string, string];
  onEditPhoto: () => void;
};

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "RM";

function HeroPill({ icon, label }: { icon: IconName; label: string }) {
  const { ms } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: ms(5),
        backgroundColor: "rgba(255,255,255,0.14)",
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: "rgba(255,255,255,0.28)",
        paddingHorizontal: ms(10),
        paddingVertical: ms(5),
        borderRadius: ms(99),
      }}
    >
      <Ionicons name={icon} size={ms(11)} color="rgba(255,255,255,0.92)" />
      <AppText
        style={{
          fontFamily: "Poppins_500Medium",
          fontSize: ms(11),
          // Explicit lineHeight so Poppins is never clipped on iOS
          lineHeight: ms(16),
          color: "rgba(255,255,255,0.94)",
        }}
      >
        {label}
      </AppText>
    </View>
  );
}

/**
 * Full-bleed cover photo with the member's identity overlaid.
 * Tapping the left/right edges steps through photos; the header floats over the image.
 */
export function ProfileHero({
  name,
  age,
  location,
  occupation,
  maritalStatus,
  completion,
  kycVerified,
  photos,
  coverGradient,
  onEditPhoto: _onEditPhoto,
}: ProfileHeroProps) {
  const { ms } = useAppTheme();
  const { spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  // Slightly taller so the avatar, name and pills never collide.
  const heroHeight = Math.min(height * 0.52, 450);

  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(photos.length - 1, 0));
  const hasPhotos = photos.length > 0;

  const goPrev = () => setActiveIdx((i) => Math.max(0, i - 1));
  const goNext = () => setActiveIdx((i) => Math.min(photos.length - 1, i + 1));

  const AVATAR = ms(84);

  return (
    <View style={{ width, height: heroHeight, backgroundColor: "#120E1A" }}>
      {/* Cover */}
      {hasPhotos ? (
        <Image
          source={{ uri: photos[safeIdx] }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={220}
          cachePolicy="memory-disk"
        />
      ) : (
        <>
          <LinearGradient
            colors={coverGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Avatar sits BELOW the floating header buttons (not behind them) */}
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              top: insets.top + ms(60),
              left: 0,
              right: 0,
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              // onPress={onEditPhoto}
              accessibilityRole="button"
              accessibilityLabel="Add your photo"
              style={{
                width: AVATAR,
                height: AVATAR,
                borderRadius: AVATAR / 2,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(255,255,255,0.14)",
                borderWidth: 2,
                borderColor: "rgba(255,255,255,0.35)",
              }}
            >
              <AppText
                style={{
                  fontFamily: "Poppins_700Bold",
                  fontSize: ms(28),
                  lineHeight: ms(38),
                  color: "#fff",
                }}
              >
                {initialsOf(name)}
              </AppText>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Top gradient — keeps floating controls readable */}
      <LinearGradient
        colors={["rgba(8,5,14,0.65)", "rgba(8,5,14,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + ms(100),
        }}
        pointerEvents="none"
      />

      {/* Bottom gradient — anchors name & stats */}
      <LinearGradient
        colors={["rgba(8,5,14,0)", "rgba(8,5,14,0.35)", "rgba(8,5,14,0.94)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "60%",
        }}
        pointerEvents="none"
      />

      {/* Photo tap zones */}
      {photos.length > 1 && (
        <>
          <TouchableOpacity
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
            onPress={goPrev}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "32%",
              height: "100%",
            }}
          />
          <TouchableOpacity
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
            onPress={goNext}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              width: "32%",
              height: "100%",
            }}
          />
        </>
      )}

      {/* Identity block */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: spacing.lg,
          right: spacing.lg,
          bottom: spacing.lg,
          gap: ms(8),
        }}
      >
        {/* Name + verified */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: ms(8),
          }}
        >
          <AppText
            numberOfLines={1}
            accessibilityRole="header"
            style={{
              flexShrink: 1,
              fontFamily: "Poppins_700Bold",
              fontSize: ms(26),
              // FIX: explicit lineHeight stops the top of the text being cut off
              lineHeight: ms(38),
              color: "#fff",
              letterSpacing: -0.3,
            }}
          >
            {name}
            {age ? `, ${age}` : ""}
          </AppText>

          {kycVerified && (
            <View
              style={{
                width: ms(22),
                height: ms(22),
                borderRadius: ms(11),
                backgroundColor: "#3B82F6",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: "rgba(255,255,255,0.7)",
              }}
            >
              <Ionicons name="checkmark" size={ms(13)} color="#fff" />
            </View>
          )}
        </View>

        {/* Location / occupation */}
        {(location || occupation) && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: ms(6),
            }}
          >
            <Ionicons
              name={location ? "location-outline" : "briefcase-outline"}
              size={ms(13)}
              color="rgba(255,255,255,0.78)"
            />
            <AppText
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontFamily: "Poppins_400Regular",
                fontSize: ms(13),
                lineHeight: ms(19),
                color: "rgba(255,255,255,0.88)",
              }}
            >
              {[location, occupation].filter(Boolean).join(" · ")}
            </AppText>
          </View>
        )}

        {/* Pills */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: ms(7),
            marginTop: ms(2),
          }}
        >
          {maritalStatus ? (
            <HeroPill icon="diamond-outline" label={maritalStatus} />
          ) : null}
          {completion > 0 ? (
            <HeroPill icon="ribbon-outline" label={`${completion}% complete`} />
          ) : null}
        </View>
      </View>
    </View>
  );
}
