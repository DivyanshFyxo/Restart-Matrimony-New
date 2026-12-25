import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { useMeterColors } from "./palette";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const STROKE = 16;
const START_DEG = 135;
const SWEEP_DEG = 270;
const DOTS = 28;

function polar(center: number, radius: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: center + radius * Math.cos(rad),
    y: center + radius * Math.sin(rad),
  };
}

type MeterGaugeProps = {
  /** 0 to 100. */
  score: number;
  /** Final text once the count-up lands, e.g. "87.5". */
  scoreText: string;
  suffix?: string;
  caption: string;
  color: string;
  size: number;
};

/** Open 270° dial: the arc, its knob and the number all move together. */
export function MeterGauge({
  score,
  scoreText,
  suffix,
  caption,
  color,
  size,
}: MeterGaugeProps) {
  const t = useAppTheme();
  const C = useMeterColors();
  const target = Math.max(0, Math.min(100, score)) / 100;
  const center = size / 2;
  const radius = (size - STROKE) / 2 - 6;
  const arcLength = 2 * Math.PI * radius * (SWEEP_DEG / 360);
  const progress = useSharedValue(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    progress.set(
      withDelay(
        150,
        withTiming(target, {
          duration: 1400,
          easing: Easing.out(Easing.cubic),
        }),
      ),
    );
  }, [progress, target]);

  useAnimatedReaction(
    () => Math.round(progress.get() * 100),
    (value, previous) => {
      if (value !== previous) runOnJS(setShown)(value);
    },
  );

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: arcLength * (1 - progress.get()),
  }));

  const knobProps = useAnimatedProps(() => {
    const rad = ((START_DEG + SWEEP_DEG * progress.get()) * Math.PI) / 180;
    return {
      cx: center + radius * Math.cos(rad),
      cy: center + radius * Math.sin(rad),
    };
  });

  const start = polar(center, radius, START_DEG);
  const end = polar(center, radius, START_DEG + SWEEP_DEG);
  const arc = `M ${start.x} ${start.y} A ${radius} ${radius} 0 1 1 ${end.x} ${end.y}`;
  const landed = shown === Math.round(target * 100);
  const numberSize = Math.round(size * 0.25);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${scoreText}${suffix ?? ""} ${caption}`}
      style={{ width: size, height: size * 0.88 }}
    >
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient
            id="meterArc"
            x1={0}
            y1={size}
            x2={size}
            y2={0}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor="#FD595C" />
            <Stop offset="0.45" stopColor="#8944FF" />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
          <RadialGradient id="meterCore" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.2} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Circle cx={center} cy={center} r={radius} fill="url(#meterCore)" />

        {Array.from({ length: DOTS + 1 }, (_, i) => {
          const at = i / DOTS;
          const point = polar(
            center,
            radius - STROKE - 4,
            START_DEG + SWEEP_DEG * at,
          );
          const lit = at * 100 <= shown;
          return (
            <Circle
              key={i}
              cx={point.x}
              cy={point.y}
              r={i % 7 === 0 ? 2.2 : 1.3}
              fill={lit ? color : C.textMuted}
              opacity={lit ? 0.9 : 0.45}
            />
          );
        })}

        <Path
          d={arc}
          stroke={C.track}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
        />
        <AnimatedPath
          d={arc}
          stroke="url(#meterArc)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={[arcLength, arcLength]}
          fill="none"
          animatedProps={arcProps}
        />
        <AnimatedCircle
          r={STROKE / 2 + 3}
          fill={C.gaugeDot}
          stroke={color}
          strokeWidth={4}
          animatedProps={knobProps}
        />
      </Svg>

      <View
        style={{
          position: "absolute",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <AppText
            maxFontSizeMultiplier={1.1}
            style={{
              fontFamily: "Poppins_700Bold",
              fontSize: numberSize,
              lineHeight: Math.round(numberSize * 1.3),
              letterSpacing: -2,
              color: C.textPrimary,
              fontVariant: ["tabular-nums"],
            }}
          >
            {landed ? scoreText : shown}
          </AppText>
          {suffix ? (
            <AppText
              maxFontSizeMultiplier={1.1}
              style={{
                fontFamily: "Poppins_600SemiBold",
                fontSize: Math.round(numberSize * 0.42),
                color: C.textSecondary,
                marginLeft: 3,
              }}
            >
              {suffix}
            </AppText>
          ) : null}
        </View>
        <AppText
          maxFontSizeMultiplier={1.2}
          style={{
            fontFamily: "Poppins_500Medium",
            fontSize: t.fs(12.5),
            color: C.textSecondary,
            marginTop: -4,
          }}
        >
          {caption}
        </AppText>
      </View>
    </View>
  );
}
