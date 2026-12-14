import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type ProfileTopBarProps = {
  /** Fallback when `scrollY` is not given: true once the page is scrolled past the hero. */
  scrolled: boolean;
  /**
   * Optional. Pass the ScrollView's offset for a bar that follows the finger
   * (no sudden jump). Without it the bar animates when `scrolled` changes.
   */
  scrollY?: SharedValue<number>;
  /** Scroll offsets where the bar starts and finishes appearing. */
  scrollRange?: [number, number];
  onMenu?: () => void;
  onShare?: () => void;
  /** Kept for the existing call sites. The camera button stays hidden for now. */
  onEditPhoto?: () => void;
  /** Title shown after scrolling. */
  title?: string;
};

type ActionButtonProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  progress: SharedValue<number>;
  onPress: () => void;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedIcon = Animated.createAnimatedComponent(Ionicons);

const BUTTON_SIZE = 40;
const SMOOTH = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * Shared-value assignments live in module-level helpers: the React Compiler
 * treats shared values captured in component scope as immutable and rejects
 * inline `sharedValue.value = ...` in handlers/effects. Call sites only pass
 * the value (a read), which is allowed.
 */
function startEntrance(target: SharedValue<number>, delay: number) {
  target.value = withDelay(
    delay,
    withSpring(1, { damping: 16, stiffness: 180 }),
  );
}

function pressButtonIn(target: SharedValue<number>) {
  target.value = withTiming(1, { duration: 70 });
}

function pressButtonOut(target: SharedValue<number>) {
  // A springy release feels alive without being bouncy.
  target.value = withSpring(0, { damping: 11, stiffness: 320, mass: 0.7 });
}

function animateToggle(target: SharedValue<number>, scrolled: boolean) {
  target.value = withTiming(scrolled ? 1 : 0, {
    duration: 380,
    easing: SMOOTH,
  });
}

/**
 * Entrance animation driven by a plain shared value. This is more reliable on
 * Android than layout animations (`entering`), which can leave a view invisible.
 */
function useEntrance(delay: number) {
  const value = useSharedValue(0);

  useEffect(() => {
    startEntrance(value, delay);
  }, [delay, value]);

  return useAnimatedStyle(() => ({
    opacity: interpolate(value.value, [0, 1], [0, 1], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(value.value, [0, 1], [-10, 0]),
      },
    ],
  }));
}

/* -------------------------------------------------------------------------- */
/* Round action button                                                        */
/* -------------------------------------------------------------------------- */

const ActionButton = memo(function ActionButton({
  icon,
  label,
  progress,
  onPress,
}: ActionButtonProps) {
  const { colors, ms } = useAppTheme();
  const pressed = useSharedValue(0);

  const buttonStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        ["rgba(0,0,0,0.28)", colors.card],
      ),
      borderColor: interpolateColor(
        p,
        [0, 1],
        ["rgba(255,255,255,0.34)", colors.cardBorder],
      ),
      shadowOpacity: interpolate(p, [0, 1], [0.2, 0]),
      transform: [{ scale: interpolate(pressed.value, [0, 1], [1, 0.88]) }],
    };
  });

  const iconStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress.value, [0, 1], ["#FFFFFF", colors.text]),
    transform: [{ scale: interpolate(pressed.value, [0, 1], [1, 0.9]) }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPressIn={() => pressButtonIn(pressed)}
      onPressOut={() => pressButtonOut(pressed)}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={[
        styles.actionButton,
        {
          width: ms(BUTTON_SIZE),
          height: ms(BUTTON_SIZE),
          borderRadius: ms(BUTTON_SIZE / 2),
        },
        buttonStyle,
      ]}
    >
      <AnimatedIcon name={icon} size={ms(20)} style={iconStyle} />
    </AnimatedPressable>
  );
});

/* -------------------------------------------------------------------------- */
/* Top bar                                                                    */
/* -------------------------------------------------------------------------- */

export function ProfileTopBar({
  scrolled,
  scrollY,
  scrollRange = [40, 150],
  onMenu = () => {},
  onShare = () => {},
  title = "My Profile",
}: ProfileTopBarProps) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const menuEntrance = useEntrance(80);
  const shareEntrance = useEntrance(160);

  // Used only when `scrollY` is not given.
  const toggle = useSharedValue(scrolled ? 1 : 0);
  const hasScrollY = scrollY !== undefined;
  const rangeStart = scrollRange[0];
  const rangeEnd = scrollRange[1];

  useEffect(() => {
    animateToggle(toggle, scrolled);
  }, [scrolled, toggle]);

  // One master value from 0 (over the photo) to 1 (solid bar).
  // Everything below is a different slice of it, so the parts reveal in order.
  const progress = useDerivedValue(() => {
    if (hasScrollY && scrollY) {
      return interpolate(
        scrollY.value,
        [rangeStart, rangeEnd],
        [0, 1],
        Extrapolation.CLAMP,
      );
    }
    return toggle.value;
  });

  // 1. The bar background fades in first.
  const backgroundStyle = useAnimatedStyle(() => {
    const p = interpolate(
      progress.value,
      [0, 0.65],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        ["rgba(255,255,255,0)", colors.background],
      ),
      borderBottomWidth: interpolate(p, [0, 1], [0, StyleSheet.hairlineWidth]),
      shadowOpacity: interpolate(p, [0, 1], [0, 0.09]),
      elevation: interpolate(p, [0, 1], [0, 4]),
    };
  });

  // The dark photo scrim goes away a little faster than the bar arrives.
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.value,
      [0, 0.55],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  // 2. The title follows slightly later and slides up into place.
  const titleStyle = useAnimatedStyle(() => {
    const p = interpolate(
      progress.value,
      [0.35, 1],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: p,
      transform: [
        { translateY: interpolate(p, [0, 1], [10, 0]) },
        { scale: interpolate(p, [0, 1], [0.92, 1]) },
      ],
    };
  });

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      {/* Photo scrim (before scrolling) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.scrim,
          { height: insets.top + ms(BUTTON_SIZE) + ms(36) },
          scrimStyle,
        ]}
      >
        <LinearGradient
          colors={["rgba(0,0,0,0.42)", "rgba(0,0,0,0.16)", "rgba(0,0,0,0)"]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Solid background (after scrolling) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.background,
          { borderBottomColor: colors.cardBorder },
          backgroundStyle,
        ]}
      />

      {/* Header row */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + ms(8),
            paddingBottom: ms(9),
            paddingHorizontal: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        {/* The buttons drop in one after another when the screen opens. */}
        <Animated.View style={menuEntrance}>
          <ActionButton
            icon="menu"
            label="Open menu"
            progress={progress}
            onPress={onMenu}
          />
        </Animated.View>

        {/* Both buttons have the same size, so the title is exactly centred. */}
        <View style={styles.titleWrapper} pointerEvents="none">
          <Animated.View style={titleStyle}>
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              style={{
                fontFamily: "Poppins_800ExtraBold",
                fontSize: ms(17),
                color: colors.text,
                letterSpacing: -0.4,
              }}
            >
              {title}
            </AppText>
          </Animated.View>
        </View>

        <Animated.View style={shareEntrance}>
          <ActionButton
            icon="share-social"
            label="Share profile"
            progress={progress}
            onPress={onShare}
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    // Android stacks by elevation over the ScrollView beneath; zIndex alone
    // doesn't guarantee the header stays on top there.
    elevation: 30,
  },

  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },

  background: {
    ...StyleSheet.absoluteFill,
    borderBottomWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    // Android draws views with a higher elevation on top, whatever the order.
    // The background gets elevation when scrolled, so the header row must be
    // higher still, or the bar covers the icons and the title.
    zIndex: 2,
    elevation: 8,
  },

  titleWrapper: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },

  actionButton: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
  },
});
