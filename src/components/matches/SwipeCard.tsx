import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useRef } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import type { MatchProfile } from "@/components/matches/match.types";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";
import { LikeIcon, DislikeIcon } from "@assets/index";
import { VerifiedIcon } from "./icons";

export type SwipeDirection = "left" | "right";

export type SwipeRequest = {
  cardId: string;
  direction: SwipeDirection;
  token: number;
};

const SWIPE_THRESHOLD = 100;
const VELOCITY_THRESHOLD = 800;
const RETURN_SPRING = { damping: 20, stiffness: 260, mass: 0.7 } as const;

type SwipeCardProps = {
  profile: MatchProfile;
  depth: number;
  isTop: boolean;
  request: SwipeRequest | null;
  onRequestSwipe: (direction: SwipeDirection) => void;
  onSwiped: (direction: SwipeDirection) => void;
  onProfilePress: () => void;
};

/** One draggable profile card. Swipe right to like, left to pass. */
export function SwipeCard({
  profile,
  depth,
  isTop,
  request,
  onRequestSwipe,
  onSwiped,
  onProfilePress,
}: SwipeCardProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const lastToken = useRef(-1);

  const animateOut = useCallback(
    (direction: SwipeDirection) => {
      const distance = screenWidth + 180;
      translateX.set(
        withTiming(
          direction === "right" ? distance : -distance,
          { duration: 230, easing: Easing.out(Easing.quad) },
          (finished) => {
            if (finished) runOnJS(onSwiped)(direction);
          },
        ),
      );
      translateY.set(withTiming(translateY.get() - 70, { duration: 230 }));
    },
    [onSwiped, screenWidth, translateX, translateY],
  );

  // Both button taps and drags go through the same exit animation.
  useEffect(() => {
    if (!isTop || !request || request.cardId !== profile.id) return;
    if (lastToken.current === request.token) return;
    lastToken.current = request.token;
    animateOut(request.direction);
  }, [animateOut, isTop, profile.id, request]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-90, 90])
    .onUpdate((event) => {
      translateX.set(event.translationX);
      translateY.set(event.translationY * 0.18);
    })
    .onEnd((event) => {
      const dx = event.translationX;
      const vx = event.velocityX;
      if (Math.abs(dx) > SWIPE_THRESHOLD || Math.abs(vx) > VELOCITY_THRESHOLD) {
        runOnJS(onRequestSwipe)(dx > 0 ? "right" : "left");
      } else {
        translateX.set(withSpring(0, RETURN_SPRING));
        translateY.set(withSpring(0, RETURN_SPRING));
      }
    });

  const tapGesture = Gesture.Tap().onEnd(() => {
    "worklet";
    if (isTop && request?.cardId !== profile.id) {
      runOnJS(onProfilePress)();
    }
  });

  const combinedGesture = Gesture.Race(panGesture, tapGesture);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      {
        rotate: `${interpolate(
          translateX.get(),
          [-screenWidth, screenWidth],
          [-14, 14],
          Extrapolation.CLAMP,
        )}deg`,
      },
    ],
  }));

  const likeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.get(),
      [24, 96],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const nopeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.get(),
      [-96, -24],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const backgroundStyle = {
    opacity: 1 - depth * 0.12,
    transform: [{ scale: 1 - depth * 0.045 }, { translateY: depth * ms(12) }],
  };

  return (
    <GestureDetector gesture={combinedGesture}>
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.cardBorder,
            borderRadius: radii.xxl,
            shadowColor: colors.shadow,
            zIndex: 10 - depth,
          },
          depth === 0 ? cardStyle : backgroundStyle,
        ]}
      >
        <View style={[styles.clip, { borderRadius: radii.xxl }]}>
          {/* Photo */}
          <Image
            source={profileImageSource(profile.photo, profile.gender)}
            contentFit="cover"
            transition={220}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.35)", "rgba(0,0,0,0.85)"]}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />

          {/* Match score badge */}
          <View
            style={{
              position: "absolute",
              top: spacing.md,
              left: spacing.md,
              flexDirection: "row",
              alignItems: "center",
              gap: ms(5),
              paddingHorizontal: spacing.sm,
              paddingVertical: ms(5),
              borderRadius: radii.pill,
              backgroundColor: "rgba(0,0,0,0.42)",
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.25)",
            }}
          >
            <Ionicons name="heart" size={ms(11)} color={colors.primary} />

            <AppText
              style={{ color: "#FFFFFF", fontSize: ms(11), fontWeight: "700" }}
            >
              {profile.matchPercent}% match
            </AppText>
          </View>

          {/* Verified badge */}
          {profile.verified ? (
            <View
              style={{
                position: "absolute",
                top: spacing.md,
                right: spacing.md,
                flexDirection: "row",
                alignItems: "center",
                gap: ms(4),
                paddingHorizontal: ms(7),
                paddingVertical: ms(5),
                borderRadius: radii.pill,
                backgroundColor: "rgba(0,0,0,0.42)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.25)",
              }}
            >
              <VerifiedIcon size={ms(13)} color={colors.success} />
              <AppText
                style={{
                  color: "#FFFFFF",
                  fontSize: ms(10),
                  fontWeight: "700",
                }}
              >
                Verified
              </AppText>
            </View>
          ) : null}

          {/* Swipe stamps */}
          <Animated.View
            style={[
              styles.stamp,
              styles.likeStamp,
              // { borderColor: colors.success, top: spacing.xxl },
              likeOpacity,
            ]}
          >
            <LikeIcon style={{ width: ms(30), height: ms(30) }} />
          </Animated.View>
          <Animated.View
            style={[
              styles.stamp,
              styles.nopeStamp,
              // { borderColor: colors.primary, top: spacing.xxl },
              nopeOpacity,
            ]}
          >
            <DislikeIcon style={{ width: ms(30), height: ms(30) }} />
          </Animated.View>

          {/* Profile details */}
          <View
            style={{
              position: "absolute",
              left: spacing.lg,
              right: spacing.lg,
              bottom: spacing.xl,
              gap: spacing.xs,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
              }}
            >
              <AppText
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  color: "#FFFFFF",
                  fontSize: ms(28),
                  fontWeight: "800",
                }}
              >
                {profile.name}
                {profile.age > 0 ? `, ${profile.age}` : ""}
              </AppText>
              {profile.verified ? (
                <VerifiedIcon size={ms(18)} color={colors.success} />
              ) : null}
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
              }}
            >
              <AppText
                style={{
                  color: "rgba(255,255,255,0.95)",
                  fontSize: ms(13),
                  fontWeight: "600",
                }}
              >
                {profile.profession || "Profile details"}
              </AppText>
              <View
                style={{
                  width: ms(4),
                  height: ms(4),
                  borderRadius: ms(2),
                  backgroundColor: "rgba(255,255,255,0.7)",
                }}
              />
              <AppText
                style={{ color: "rgba(255,255,255,0.9)", fontSize: ms(13) }}
              >
                {profile.city}
              </AppText>
              {profile.distanceKm > 0 ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: ms(3),
                  }}
                >
                  <Ionicons
                    name="location-outline"
                    size={ms(13)}
                    color="rgba(255,255,255,0.85)"
                  />
                  <AppText
                    style={{
                      color: "rgba(255,255,255,0.85)",
                      fontSize: ms(11),
                    }}
                  >
                    {profile.distanceKm} km away
                  </AppText>
                </View>
              ) : null}
            </View>

            {profile.bio && (
              <AppText
                numberOfLines={3}
                style={{
                  color: "rgba(255,255,255,0.88)",
                  fontSize: ms(12.5),
                  lineHeight: ms(19),
                  fontWeight: "500",
                }}
              >
                {profile.bio}
              </AppText>
            )}

            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: ms(7),
                marginTop: ms(4),
              }}
            >
              {profile.interests.slice(0, 4).map((interest) => (
                <View
                  key={interest}
                  style={{
                    paddingHorizontal: spacing.sm + 2,
                    paddingVertical: ms(5),
                    borderRadius: radii.pill,
                    backgroundColor: "rgba(255,255,255,0.16)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.25)",
                  }}
                >
                  <AppText
                    style={{
                      color: "#FFFFFF",
                      fontSize: ms(10.5),
                      fontWeight: "600",
                      letterSpacing: 0.2,
                    }}
                  >
                    {interest}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
  clip: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  stamp: {
    position: "absolute",
    paddingHorizontal: 14,
    paddingVertical: 6,
    // borderWidth: 3,
    // borderRadius: 10,
    // backgroundColor: "rgba(0,0,0,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  likeStamp: {
    left: 24,
    transform: [{ rotate: "-15deg" }],
  },
  nopeStamp: {
    right: 24,
    transform: [{ rotate: "15deg" }],
  },
});
