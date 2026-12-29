import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { STAGES, type ReadinessLevel } from "./readiness";

type MeterJourneyProps = {
  /** 0 to 100. */
  score: number;
  level: ReadinessLevel;
  /** Smaller, without stage names, for the card on Home. */
  compact?: boolean;
  colors: {
    fill: string;
    track: string;
    bubble: string;
    bubbleText: string;
    text: string;
    textMuted: string;
  };
  /** Change it to run the animation again. */
  replay?: number;
};

/**
 * The score as a journey from healing to ready: a heart travels along the
 * line and carries the percentage in a bubble above it.
 */
export function MeterJourney({
  score,
  level,
  compact = false,
  colors,
  replay = 0,
}: MeterJourneyProps) {
  const { spacing, radii, ms, fs } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);

  const thumb = ms(compact ? 22 : 30);
  const line = ms(compact ? 8 : 12);
  const bubble = ms(compact ? 58 : 88);
  const tail = ms(compact ? 8 : 12);
  const end = (Math.max(0, Math.min(100, score)) / 100) * width;

  useEffect(() => {
    if (!width) return;
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }),
    );
  }, [progress, reduceMotion, replay, width, score]);

  // Everything stays inside the line at both ends; the tail keeps pointing at the heart.
  const heartStyle = useAnimatedStyle(() => {
    const x = progress.get() * end - thumb / 2;
    return {
      transform: [{ translateX: Math.max(0, Math.min(width - thumb, x)) }],
    };
  });
  const bubbleStyle = useAnimatedStyle(() => {
    const x = progress.get() * end - bubble / 2;
    return {
      transform: [{ translateX: Math.max(0, Math.min(width - bubble, x)) }],
    };
  });
  const tailStyle = useAnimatedStyle(() => {
    const heart = Math.max(
      thumb / 2,
      Math.min(width - thumb / 2, progress.get() * end),
    );
    return {
      transform: [{ translateX: heart - tail / 2 }, { rotate: "45deg" }],
    };
  });
  const fillStyle = useAnimatedStyle(() => ({
    width: Math.max(line, progress.get() * end),
  }));

  const stage = STAGES.find((item) => item.id === level);

  return (
    <View
      accessible
      accessibilityLabel={`${score}% ready. Stage: ${stage?.label ?? ""}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ alignSelf: "stretch", opacity: width ? 1 : 0 }}
    >
      <View style={{ paddingBottom: tail / 2 + ms(3) }}>
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              bottom: ms(3) + tail / 4,
              width: tail,
              height: tail,
              borderRadius: 2,
              backgroundColor: colors.bubble,
            },
            tailStyle,
          ]}
        />
        <Animated.View
          style={[
            {
              width: bubble,
              alignItems: "center",
              paddingVertical: ms(compact ? 2 : 4),
              borderRadius: compact ? radii.md : radii.lg,
              backgroundColor: colors.bubble,
            },
            bubbleStyle,
          ]}
        >
          <AppText
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={{
              fontFamily: "Poppins_700Bold",
              fontSize: fs(compact ? 17 : 28),
              lineHeight: Math.round(fs(compact ? 17 : 28) * 1.35),
              color: colors.bubbleText,
              fontVariant: ["tabular-nums"],
            }}
          >
            {score}%
          </AppText>
        </Animated.View>
      </View>

      <View style={{ height: thumb, justifyContent: "center" }}>
        <View
          style={{
            height: line,
            borderRadius: line / 2,
            overflow: "hidden",
            backgroundColor: colors.track,
          }}
        >
          <Animated.View
            style={[
              {
                height: line,
                borderRadius: line / 2,
                backgroundColor: colors.fill,
              },
              fillStyle,
            ]}
          />
        </View>
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              width: thumb,
              height: thumb,
              borderRadius: thumb / 2,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#fff",
              borderWidth: 2,
              borderColor: colors.fill,
            },
            heartStyle,
          ]}
        >
          <Ionicons name="heart" size={thumb * 0.5} color={colors.fill} />
        </Animated.View>
      </View>

      {compact ? null : (
        <View style={{ flexDirection: "row", marginTop: spacing.xs }}>
          {STAGES.map((item, index) => (
            <View
              key={item.id}
              style={{ flex: item.end - (STAGES[index - 1]?.end ?? 0) }}
            >
              <AppText
                variant={item.id === level ? "label" : "caption"}
                align={
                  index === 0
                    ? "left"
                    : index === STAGES.length - 1
                      ? "right"
                      : "center"
                }
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                style={{
                  color: item.id === level ? colors.text : colors.textMuted,
                }}
              >
                {item.label}
              </AppText>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
