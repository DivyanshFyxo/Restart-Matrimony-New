import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";

type ProfileCompletionCardProps = {
  completion: number;
  title?: string;
  description?: string;
  ctaLabel?: string;
  onPress: () => void;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function getStatusLabel(percent: number): string {
  if (percent >= 100) return "Complete";
  if (percent >= 80) return "Almost there";
  if (percent >= 40) return "Good progress";
  return "Just started";
}

export function ProfileCompletionCard({
  completion,
  title = "Complete Your Profile",
  description = "Finish a few steps to unlock better matches.",
  ctaLabel = "Continue",
  onPress,
}: ProfileCompletionCardProps) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();

  const percent = Math.min(100, Math.max(0, Math.round(completion)));
  const remaining = 100 - percent;

  const ringSize = ms(68);
  const strokeW = ms(6);
  const radius = (ringSize - strokeW) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = ringSize / 2;

  const trackColor = isDark ? "rgba(255,255,255,0.08)" : colors.primarySoft;
  const softBg = isDark ? colors.surface : colors.primarySoft;

  // The ring fills smoothly from 0 to the current percent.
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(percent / 100, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [percent, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${percent} percent complete. ${ctaLabel}`}
      style={{
        marginHorizontal: spacing.lg,
        borderRadius: radii.xl,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.2 : 0.07,
        shadowRadius: 12,
        elevation: 1,
      }}
    >
      {/* Accent line at the top of the card */}
      {/* <View
        style={{
          height: ms(4),
          backgroundColor: colors.primary,
        }}
      /> */}

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {/* Ring + text */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
          }}
        >
          <View
            style={{
              width: ringSize,
              height: ringSize,
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Svg
              width={ringSize}
              height={ringSize}
              style={{ position: "absolute" }}
            >
              <Circle
                cx={center}
                cy={center}
                r={radius}
                stroke={trackColor}
                strokeWidth={strokeW}
                fill="none"
              />
              <AnimatedCircle
                cx={center}
                cy={center}
                r={radius}
                stroke={colors.primary}
                strokeWidth={strokeW}
                fill="none"
                strokeDasharray={circumference}
                animatedProps={animatedProps}
                strokeLinecap="round"
                rotation="-90"
                origin={`${center}, ${center}`}
              />
            </Svg>
            <AppText
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(16),
                lineHeight: ms(22),
                color: colors.text,
              }}
            >
              {percent}%
            </AppText>
          </View>

          <View style={{ flex: 1, minWidth: 0, gap: ms(4) }}>
            {/* Status chip */}
            <View
              style={{
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: ms(8),
                paddingVertical: ms(3),
                borderRadius: radii.pill,
                backgroundColor: softBg,
              }}
            >
              <View
                style={{
                  width: ms(6),
                  height: ms(6),
                  borderRadius: ms(3),
                  backgroundColor: colors.primary,
                }}
              />
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(10),
                  lineHeight: ms(14),
                  color: colors.primary,
                }}
              >
                {getStatusLabel(percent)}
              </AppText>
            </View>

            <AppText
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(16),
                lineHeight: ms(22),
                color: colors.text,
              }}
              numberOfLines={2}
            >
              {title}
            </AppText>

            <AppText
              style={{
                fontFamily: "Poppins_400Regular",
                fontSize: ms(11),
                lineHeight: ms(17),
                color: colors.textMuted,
              }}
              numberOfLines={2}
            >
              {description}
            </AppText>
          </View>
        </View>

        {/* Footer: hint + button */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.md,
            paddingTop: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.cardBorder,
          }}
        >
          <View
            style={{
              flex: 1,
              minWidth: 0,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Ionicons
              name={remaining > 0 ? "sparkles" : "checkmark-circle"}
              size={ms(14)}
              color={colors.primary}
            />
            <AppText
              style={{
                flex: 1,
                fontFamily: "Poppins_500Medium",
                fontSize: ms(11),
                lineHeight: ms(16),
                color: colors.textMuted,
              }}
              numberOfLines={2}
            >
              {remaining > 0
                ? `${remaining}% left to get better matches`
                : "Your profile is fully complete"}
            </AppText>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: ms(6),
              paddingHorizontal: spacing.md,
              paddingVertical: ms(9),
              minHeight: ms(36),
              borderRadius: radii.pill,
              backgroundColor: colors.primary,
            }}
          >
            <AppText
              style={{
                fontFamily: "Poppins_600SemiBold",
                fontSize: ms(11),
                color: colors.textInverse,
              }}
            >
              {ctaLabel}
            </AppText>
            <Ionicons
              name="arrow-forward"
              size={ms(14)}
              color={colors.textInverse}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export { ProfileCompletionCard as ProfileProgressCard };
