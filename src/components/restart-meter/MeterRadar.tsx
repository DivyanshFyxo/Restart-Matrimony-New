import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Line, Polygon } from "react-native-svg";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { useMeterColors } from "./palette";

export type RadarAxis = {
  key: string;
  label: string;
  icon: AppIconName;
};

export type RadarSeries = {
  name: string;
  color: string;
  /** One 0-100 value per axis, in the same order. */
  values: number[];
};

const RINGS = [0.25, 0.5, 0.75, 1];

/** Needs at least three axes to make a shape. */
export const MIN_RADAR_AXES = 3;

/** The dimensions as a shape. With two people, overlap reads as common ground. */
export function MeterRadar({
  axes,
  series,
  size,
}: {
  axes: RadarAxis[];
  series: RadarSeries[];
  size: number;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  const grow = useSharedValue(0);

  useEffect(() => {
    grow.set(
      withDelay(
        350,
        withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
      ),
    );
  }, [grow]);

  const shapeStyle = useAnimatedStyle(() => ({
    opacity: grow.get(),
    transform: [{ scale: 0.4 + grow.get() * 0.6 }],
  }));

  if (axes.length < MIN_RADAR_AXES) return null;

  const chip = t.ms(34);
  const center = size / 2;
  const radius = center - chip - 6;
  const at = (index: number, distance: number) => {
    const angle = (index / axes.length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: center + Math.cos(angle) * distance,
      y: center + Math.sin(angle) * distance,
    };
  };
  const ringPoints = (scale: number) =>
    axes
      .map((_, i) => {
        const p = at(i, radius * scale);
        return `${p.x},${p.y}`;
      })
      .join(" ");

  const summary = series
    .map(
      (s) =>
        `${s.name}: ${axes
          .map((axis, i) => `${axis.label} ${Math.round(s.values[i] ?? 0)}%`)
          .join(", ")}`,
    )
    .join(". ");

  return (
    <View style={{ alignItems: "center", gap: t.spacing.md }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={summary}
        style={{ width: size, height: size }}
      >
        <Svg width={size} height={size} style={{ position: "absolute" }}>
          {RINGS.map((ring) => (
            <Polygon
              key={ring}
              points={ringPoints(ring)}
              fill="none"
              stroke={C.track}
              strokeWidth={1}
            />
          ))}
          {axes.map((axis, i) => {
            const p = at(i, radius);
            return (
              <Line
                key={axis.key}
                x1={center}
                y1={center}
                x2={p.x}
                y2={p.y}
                stroke={C.track}
                strokeWidth={1}
              />
            );
          })}
        </Svg>

        <Animated.View
          style={[{ position: "absolute", width: size, height: size }, shapeStyle]}
        >
          <Svg width={size} height={size}>
            {series.map((s) => {
              const points = axes.map((_, i) =>
                at(
                  i,
                  (radius * Math.max(4, Math.min(100, s.values[i] ?? 0))) / 100,
                ),
              );
              return [
                <Polygon
                  key={`${s.name}-shape`}
                  points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill={s.color}
                  fillOpacity={0.14}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />,
                ...points.map((p, i) => (
                  <Circle
                    key={`${s.name}-${axes[i]?.key}`}
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill={s.color}
                  />
                )),
              ];
            })}
          </Svg>
        </Animated.View>

        {axes.map((axis, i) => {
          const p = at(i, radius + chip / 2 + 6);
          return (
            <View
              key={axis.key}
              style={{
                position: "absolute",
                left: p.x - chip / 2,
                top: p.y - chip / 2,
                width: chip,
                height: chip,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppIcon name={axis.icon} size={t.ms(24)} />
            </View>
          );
        })}
      </View>

      {series.length > 1 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: t.spacing.lg,
          }}
        >
          {series.map((s) => (
            <View
              key={s.name}
              style={{ flexDirection: "row", alignItems: "center", gap: 7 }}
            >
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: s.color,
                }}
              />
              <AppText
                style={{
                  fontFamily: "Poppins_500Medium",
                  fontSize: t.fs(12.5),
                  color: C.textSecondary,
                }}
              >
                {s.name}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
