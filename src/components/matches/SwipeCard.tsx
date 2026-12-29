import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useCallback } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import type { MatchProfile } from "@/components/matches/match.types";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";
import { lightImpactHaptic } from "@/utils/haptic";
import { MatchRing } from "./MatchRing";

export type SwipeDirection = "left" | "right";

const SWIPE_THRESHOLD = 100;
const VELOCITY_THRESHOLD = 800;
const MAX_INTERESTS = 3;
const RETURN_SPRING = { damping: 20, stiffness: 260, mass: 0.7 } as const;

/** How far each waiting card peeks out above the one in front of it. */
export const CARD_PEEK = 10;

type SwipeCardProps = {
  profile: MatchProfile;
  /** For the avatar, when the profile has no photo and no gender. */
  fallbackGender?: string;
  /** 0 is the front card, 1 the one behind it. */
  depth: number;
  /** Place in the whole pile, which stays the same while cards leave. */
  order: number;
  /** Place of the front card. Moves with the swipe, ahead of React. */
  front: SharedValue<number>;
  isTop: boolean;
  /** Decided and on its way out, above the other cards. */
  leaving: boolean;
  /** The moment the card is let go or a button is pressed. */
  onSwipe: (profile: MatchProfile, direction: SwipeDirection) => void;
  /** The card is off the screen. */
  onGone: (profile: MatchProfile, direction: SwipeDirection) => void;
  onProfilePress: (profile: MatchProfile) => void;
};

/**
 * A button that sits inside the draggable card. It uses its own tap gesture so
 * pressing it never also triggers the card's "open profile" tap underneath.
 */
function CardAction({
  label,
  icon,
  size,
  iconSize,
  background,
  foreground,
  text,
  onPress,
}: {
  label: string;
  icon: AppIconName;
  size: number;
  iconSize: number;
  background: string;
  foreground: string;
  /** Turns the circle into a pill that fills the free width. */
  text?: string;
  onPress: () => void;
}) {
  const { ms } = useAppTheme();
  const pressed = useSharedValue(0);

  const press = useCallback(() => {
    lightImpactHaptic();
    onPress();
  }, [onPress]);

  const tap = Gesture.Tap()
    .maxDuration(600)
    .onBegin(() => {
      pressed.set(withTiming(1, { duration: 80 }));
    })
    .onEnd(() => {
      runOnJS(press)();
    })
    .onFinalize(() => {
      pressed.set(withTiming(0, { duration: 160 }));
    });

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.get() * 0.08 }],
  }));

  return (
    <GestureDetector gesture={tap}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={press}
        onAccessibilityTap={press}
        style={[
          {
            height: size,
            borderRadius: size / 2,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: ms(6),
            backgroundColor: background,
          },
          text ? { flex: 1 } : { width: size },
          pressStyle,
        ]}
      >
        {text ? (
          <AppText
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={{
              fontFamily: "Poppins_600SemiBold",
              fontSize: ms(14),
              color: foreground,
            }}
          >
            {text}
          </AppText>
        ) : null}
        <AppIcon name={icon} size={iconSize} color={foreground} />
      </Animated.View>
    </GestureDetector>
  );
}

function DetailRow({ icon, text }: { icon: AppIconName; text: string }) {
  const { ms } = useAppTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: ms(7) }}>
      <AppIcon name={icon} size={ms(18)} color="#FFFFFF" />
      <AppText
        numberOfLines={1}
        style={{
          flexShrink: 1,
          fontFamily: "Poppins_500Medium",
          fontSize: ms(14),
          color: "#FFFFFF",
        }}
      >
        {text}
      </AppText>
    </View>
  );
}

/** One draggable profile card. Swipe right to like, left to pass. */
export const SwipeCard = memo(function SwipeCard({
  profile,
  fallbackGender,
  depth,
  order,
  front,
  isTop,
  leaving,
  onSwipe,
  onGone,
  onProfilePress,
}: SwipeCardProps) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const decided = useSharedValue(false);

  // Runs on the UI thread, so the card leaves at the speed of the finger
  // without waiting for React or the server.
  const flyOut = useCallback(
    (direction: SwipeDirection, velocity: number) => {
      "worklet";
      if (decided.get()) return;
      decided.set(true);
      const target = (direction === "right" ? 1 : -1) * (screenWidth + 180);
      const distance = Math.abs(target - translateX.get());
      const duration = Math.min(
        300,
        Math.max(170, (2000 * distance) / Math.max(Math.abs(velocity), 1)),
      );
      runOnJS(onSwipe)(profile, direction);
      translateX.set(
        withTiming(
          target,
          { duration, easing: Easing.out(Easing.quad) },
          (finished) => {
            if (finished) runOnJS(onGone)(profile, direction);
          },
        ),
      );
      translateY.set(withTiming(translateY.get() - 50, { duration }));
      // The next card comes forward in the same frame.
      front.set(
        withTiming(order + 1, {
          duration: 280,
          easing: Easing.out(Easing.cubic),
        }),
      );
    },
    [
      decided,
      front,
      onGone,
      onSwipe,
      order,
      profile,
      screenWidth,
      translateX,
      translateY,
    ],
  );

  // Waiting cards glide forward as the one in front leaves.
  const stack = useDerivedValue(() => Math.max(0, order - front.get()));

  const stackStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -stack.get() * CARD_PEEK },
      { scale: 1 - stack.get() * 0.06 },
    ],
  }));

  // A shade, not transparency: see-through cards would show each other's text.
  const shadeStyle = useAnimatedStyle(() => ({
    opacity: Math.min(0.7, stack.get() * 0.35),
  }));

  const panGesture = Gesture.Pan()
    .enabled(isTop)
    .activeOffsetX([-8, 8])
    .failOffsetY([-90, 90])
    .onUpdate((event) => {
      if (decided.get()) return;
      translateX.set(event.translationX);
      translateY.set(event.translationY * 0.18);
    })
    .onEnd((event) => {
      if (decided.get()) return;
      const dx = event.translationX;
      const vx = event.velocityX;
      if (Math.abs(dx) > SWIPE_THRESHOLD || Math.abs(vx) > VELOCITY_THRESHOLD) {
        // A flick to the side counts even when the finger has moved only a little.
        const right =
          Math.abs(dx) > SWIPE_THRESHOLD ? dx > 0 : vx > 0;
        flyOut(right ? "right" : "left", vx);
      } else {
        translateX.set(withSpring(0, RETURN_SPRING));
        translateY.set(withSpring(0, RETURN_SPRING));
      }
    });

  const tapGesture = Gesture.Tap().onEnd(() => {
    "worklet";
    if (isTop && !decided.get()) runOnJS(onProfilePress)(profile);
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

  const likeStampStyle = useAnimatedStyle(() => {
    const amount = interpolate(
      translateX.get(),
      [20, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return { opacity: amount, transform: [{ scale: 0.6 + amount * 0.4 }] };
  });

  const passStampStyle = useAnimatedStyle(() => {
    const amount = interpolate(
      translateX.get(),
      [-SWIPE_THRESHOLD, -20],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity: amount, transform: [{ scale: 0.6 + amount * 0.4 }] };
  });

  const likeTintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.get(),
      [0, SWIPE_THRESHOLD * 1.5],
      [0, 0.45],
      Extrapolation.CLAMP,
    ),
  }));

  const passTintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.get(),
      [-SWIPE_THRESHOLD * 1.5, 0],
      [0.55, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const location = [
    profile.city,
    profile.distanceKm > 0 ? `${profile.distanceKm} km away` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const extraInterests = profile.interests.length - MAX_INTERESTS;
  const stampSize = ms(92);

  return (
    <Animated.View
      pointerEvents={isTop ? "auto" : "none"}
      accessibilityElementsHidden={!isTop}
      importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
      style={[styles.stackSlot, { zIndex: leaving ? 20 : 10 - depth }, stackStyle]}
    >
      <GestureDetector gesture={combinedGesture}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderRadius: radii.xxl,
              shadowOpacity: isDark ? 0.45 : 0.18,
            },
            cardStyle,
          ]}
        >
          <View style={[styles.clip, { borderRadius: radii.xxl }]}>
            {/* Photo: anchored high so tall crops keep the face */}
            <Image
              source={profileImageSource(
                profile.photo,
                profile.gender ?? fallbackGender,
              )}
              contentFit="cover"
              contentPosition="top center"
              transition={220}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[
                "rgba(19,15,26,0.45)",
                "rgba(19,15,26,0)",
                "rgba(19,15,26,0)",
                "rgba(19,15,26,0.78)",
                "rgba(19,15,26,0.96)",
              ]}
              locations={[0, 0.18, 0.42, 0.72, 1]}
              style={StyleSheet.absoluteFill}
            />

            {/* Drag feedback */}
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: colors.primary },
                likeTintStyle,
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: "#130F1A" },
                passTintStyle,
              ]}
            />

            {/* Top badges */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: spacing.md,
                left: spacing.md,
                right: spacing.md,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              {/* 0 means "not scored yet", so there is nothing to show */}
              {profile.matchPercent > 0 ? (
                <MatchRing percent={profile.matchPercent} />
              ) : null}
              <View style={{ flex: 1 }} />
              {profile.verified ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: ms(5),
                    paddingLeft: ms(8),
                    paddingRight: ms(11),
                    paddingVertical: ms(5),
                    borderRadius: radii.pill,
                    backgroundColor: "rgba(19,15,26,0.6)",
                  }}
                >
                  <AppIcon
                    name="verified"
                    size={ms(16)}
                    color="#FFFFFF"
                    accent="#2FA66F"
                  />
                  <AppText
                    style={{
                      color: "#FFFFFF",
                      fontSize: ms(12),
                      fontFamily: "Poppins_600SemiBold",
                    }}
                  >
                    Verified
                  </AppText>
                </View>
              ) : null}
            </View>

            {/* Swipe stamps */}
            <View pointerEvents="none" style={styles.stampLayer}>
              <Animated.View
                style={[
                  styles.stamp,
                  {
                    width: stampSize,
                    height: stampSize,
                    borderRadius: stampSize / 2,
                    backgroundColor: "#FFFFFF",
                  },
                  likeStampStyle,
                ]}
              >
                <AppIcon name="heart-filled" size={ms(50)} color={colors.primary} />
              </Animated.View>
              <Animated.View
                style={[
                  styles.stamp,
                  {
                    width: stampSize,
                    height: stampSize,
                    borderRadius: stampSize / 2,
                    backgroundColor: "#FFFFFF",
                  },
                  passStampStyle,
                ]}
              >
                <AppIcon name="close" size={ms(60)} color="#130F1A" />
              </Animated.View>
            </View>

            {/* Profile details */}
            <View
              style={{
                position: "absolute",
                left: spacing.lg,
                right: spacing.lg,
                bottom: spacing.lg,
              }}
            >
              <AppText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={{
                  color: "#FFFFFF",
                  fontSize: ms(29),
                  fontFamily: "Poppins_700Bold",
                  letterSpacing: -0.5,
                }}
              >
                {profile.name}
                {profile.age > 0 ? (
                  <AppText
                    style={{
                      color: "rgba(255,255,255,0.9)",
                      fontSize: ms(27),
                      fontFamily: "Poppins_400Regular",
                    }}
                  >
                    {`, ${profile.age}`}
                  </AppText>
                ) : null}
              </AppText>

              <View style={{ gap: ms(2), marginTop: ms(2) }}>
                {profile.profession ? (
                  <DetailRow icon="work" text={profile.profession} />
                ) : null}
                {location ? (
                  <DetailRow icon="location" text={location} />
                ) : null}
              </View>

              {profile.bio ? (
                <AppText
                  numberOfLines={2}
                  style={{
                    color: "rgba(255,255,255,0.86)",
                    fontSize: ms(13.5),
                    lineHeight: ms(20),
                    marginTop: ms(8),
                  }}
                >
                  {profile.bio}
                </AppText>
              ) : null}

              {profile.interests.length > 0 ? (
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: ms(6),
                    marginTop: ms(10),
                  }}
                >
                  {[
                    ...profile.interests.slice(0, MAX_INTERESTS),
                    ...(extraInterests > 0 ? [`+${extraInterests}`] : []),
                  ].map((interest) => (
                    <View
                      key={interest}
                      style={{
                        paddingHorizontal: ms(11),
                        paddingVertical: ms(4),
                        borderRadius: radii.pill,
                        backgroundColor: "rgba(255,255,255,0.18)",
                      }}
                    >
                      <AppText
                        style={{
                          color: "#FFFFFF",
                          fontSize: ms(12),
                          fontFamily: "Poppins_500Medium",
                        }}
                      >
                        {interest}
                      </AppText>
                    </View>
                  ))}
                </View>
              ) : null}

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                  marginTop: spacing.lg,
                }}
              >
                <CardAction
                  label={`Pass on ${profile.name}`}
                  icon="close"
                  size={ms(58)}
                  iconSize={ms(34)}
                  background="#FFFFFF"
                  foreground="#130F1A"
                  onPress={() => flyOut("left", 0)}
                />
                <CardAction
                  label={`View ${profile.name}'s profile`}
                  text="View profile"
                  icon="chevron"
                  size={ms(48)}
                  iconSize={ms(20)}
                  background="rgba(255,255,255,0.18)"
                  foreground="#FFFFFF"
                  onPress={() => onProfilePress(profile)}
                />
                <CardAction
                  label={`Like ${profile.name}`}
                  icon="heart-filled"
                  size={ms(58)}
                  iconSize={ms(29)}
                  background={colors.primary}
                  foreground="#FFFFFF"
                  onPress={() => flyOut("right", 0)}
                />
              </View>
            </View>

            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: colors.background },
                shadeStyle,
              ]}
            />
          </View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  stackSlot: {
    ...StyleSheet.absoluteFill,
    // Scale from the top edge so the peek above the front card is exact.
    transformOrigin: "top",
  },
  card: {
    flex: 1,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 22,
    elevation: 10,
  },
  clip: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
  },
  stampLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
  },
  stamp: {
    position: "absolute",
    top: "28%",
    alignItems: "center",
    justifyContent: "center",
  },
});
