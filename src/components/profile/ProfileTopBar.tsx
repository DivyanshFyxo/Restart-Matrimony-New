import Ionicons from "@expo/vector-icons/Ionicons";
import { memo, useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type ProfileTopBarProps = {
  scrolled: boolean;
  onMenu?: () => void;
  onShare?: () => void;
  onEditPhoto?: () => void;
};

type ActionButtonProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  progress: SharedValue<number>;
  onPress: () => void;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const BUTTON_SIZE = 40;

const ActionButton = memo(function ActionButton({
  icon,
  label,
  progress,
  onPress,
}: ActionButtonProps) {
  const { colors, ms } = useAppTheme();

  const buttonStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        ["rgba(255,255,255,0.16)", "rgba(245,242,250,0.95)"],
      ),
      borderColor: interpolateColor(
        p,
        [0, 1],
        ["rgba(255,255,255,0.30)", "rgba(233,227,239,0.85)"],
      ),
      transform: [{ scale: interpolate(p, [0, 1], [1, 0.98]) }],
    };
  });

  const lightIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [1, 0]),
  }));

  const darkIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1]),
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      hitSlop={8}
      style={[
        styles.actionButton,
        {
          width: ms(BUTTON_SIZE),
          height: ms(BUTTON_SIZE),
          borderRadius: ms(BUTTON_SIZE / 2),
          shadowColor: "#000000",
        },
        buttonStyle,
      ]}
    >
      <View style={styles.iconCenter}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.iconCenter, lightIconStyle]}
        >
          <Ionicons
            name={icon}
            size={ms(20)}
            color="#FFFFFF"
            style={{
              textShadowColor: "rgba(0,0,0,0.22)",
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 4,
            }}
          />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[styles.iconCenter, darkIconStyle]}
        >
          <Ionicons name={icon} size={ms(20)} color={colors.text} />
        </Animated.View>
      </View>
    </AnimatedPressable>
  );
});

export function ProfileTopBar({
  scrolled,
  onMenu,
  onShare,
  onEditPhoto,
}: ProfileTopBarProps) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(scrolled ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(scrolled ? 1 : 0, { duration: 220 });
  }, [scrolled, progress]);

  const backgroundStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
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

  const titleStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
      transform: [
        { translateY: interpolate(p, [0, 1], [8, 0]) },
        { scale: interpolate(p, [0, 1], [0.94, 1]) },
      ],
    };
  });

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      {/* Background */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.background,
          {
            borderBottomColor: colors.cardBorder,
            shadowColor: "#000000",
          },
          backgroundStyle,
        ]}
      />

      {/* Header */}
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
        <ActionButton
          icon="menu"
          label="Open menu"
          progress={progress}
          onPress={onMenu}
        />

        <View style={styles.titleWrapper} pointerEvents="none">
          <Animated.View style={titleStyle}>
            <AppText
              numberOfLines={1}
              style={{
                fontFamily: "Poppins_800ExtraBold",
                fontSize: ms(17),
                color: colors.text,
                letterSpacing: -0.4,
              }}
            >
              My Profile
            </AppText>
          </Animated.View>
        </View>

        <ActionButton
          icon="share-social"
          label="Share profile"
          progress={progress}
          onPress={onShare}
        />

        {/* <ActionButton
          icon="camera"
          label="Edit photos"
          progress={progress}
          onPress={onEditPhoto}
        /> */}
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
  },

  background: {
    ...StyleSheet.absoluteFill,
    borderBottomWidth: StyleSheet.hairlineWidth,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowRadius: 10,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
  },

  titleWrapper: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },

  actionButton: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  iconCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
});
