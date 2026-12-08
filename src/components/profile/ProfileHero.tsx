import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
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
  onEditPhoto,
}: ProfileHeroProps) {
  const { spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.min(height * 0.5, 340);

  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(photos.length - 1, 0));
  const hasPhotos = photos.length > 0;

  const goPrev = () => setActiveIdx((i) => Math.max(0, i - 1));
  const goNext = () => setActiveIdx((i) => Math.min(photos.length - 1, i + 1));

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
          <View
            style={{
              ...StyleSheet.absoluteFill,
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: ms(100),
            }}
          >
            <View
              style={{
                width: ms(104),
                height: ms(104),
                borderRadius: ms(52),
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
                  fontSize: ms(34),
                  color: "#fff",
                }}
              >
                {initialsOf(name)}
              </AppText>
            </View>

            <Pressable
              onPress={onEditPhoto}
              accessibilityRole="button"
              accessibilityLabel="Add your photo"
              style={({ pressed }) => ({
                marginTop: ms(16),
                flexDirection: "row",
                alignItems: "center",
                gap: ms(7),
                backgroundColor: "rgba(18,14,26,0.45)",
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: "rgba(255,255,255,0.45)",
                paddingHorizontal: spacing.md + 2,
                paddingVertical: ms(8),
                borderRadius: ms(99),
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Ionicons name="camera-outline" size={ms(15)} color="#fff" />
              <AppText
                style={{
                  fontFamily: "Poppins_500Medium",
                  fontSize: ms(12),
                  color: "#fff",
                }}
              >
                Add your photo
              </AppText>
            </Pressable>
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
          height: "66%",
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

      {/* Photo progress indicators */}
      {/* {photos.length > 1 && (
        <View
          style={{
            position: "absolute",
            top: insets.top + ms(56),
            left: spacing.lg,
            right: spacing.lg,
            flexDirection: "row",
            gap: ms(4),
          }}
          pointerEvents="none"
        >
          {photos.map((photo, index) => (
            <View
              key={`${photo}-${index}`}
              style={{
                flex: 1,
                height: ms(2.5),
                borderRadius: ms(99),
                backgroundColor:
                  index === safeIdx ? "#FFFFFF" : "rgba(255,255,255,0.35)",
              }}
            />
          ))}
        </View>
      )} */}

      {/* Photo counter (small, subtle) */}
      {/* {photos.length > 1 && (
        <View
          style={{
            position: "absolute",
            top: insets.top + ms(72),
            right: spacing.lg,
            backgroundColor: "rgba(0,0,0,0.35)",
            paddingHorizontal: ms(8),
            paddingVertical: ms(3),
            borderRadius: ms(99),
          }}
          pointerEvents="none"
        >
          <AppText
            style={{
              fontFamily: "Poppins_500Medium",
              fontSize: ms(10),
              color: "rgba(255,255,255,0.9)",
            }}
          >
            {safeIdx + 1}/{photos.length}
          </AppText>
        </View>
      )} */}

      {/* Identity block */}
      <Animated.View
        entering={FadeInDown.duration(360).delay(80)}
        style={{
          position: "absolute",
          left: spacing.lg,
          right: spacing.lg,
          bottom: ms(52),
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
      </Animated.View>
    </View>
  );
}
