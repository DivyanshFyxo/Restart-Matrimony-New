import { useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS, useSharedValue } from "react-native-reanimated";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type ThumbProps = {
  label: string;
  valueText: string;
  index: number;
  /** Pixels between two steps. */
  step: number;
  onMove: (index: number) => void;
};

const THUMB = 28;
const TOUCH = 44;

function Thumb({ label, valueText, index, step, onMove }: ThumbProps) {
  const { colors } = useAppTheme();
  const start = useSharedValue(0);
  const last = useSharedValue(index);

  const pan = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .failOffsetY([-14, 14])
    .onStart(() => {
      start.set(index);
      last.set(index);
    })
    .onUpdate((event) => {
      if (step <= 0) return;
      const next = Math.round(start.get() + event.translationX / step);
      if (next === last.get()) return;
      last.set(next);
      runOnJS(onMove)(next);
    });

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={({ nativeEvent }) =>
          onMove(index + (nativeEvent.actionName === "increment" ? 1 : -1))
        }
        style={{
          position: "absolute",
          left: index * step - (TOUCH - THUMB) / 2,
          width: TOUCH,
          height: TOUCH,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: THUMB,
            height: THUMB,
            borderRadius: THUMB / 2,
            borderWidth: 3,
            borderColor: colors.primary,
            backgroundColor: "#FFFFFF",
          }}
        />
      </View>
    </GestureDetector>
  );
}

type RangeSliderProps = {
  label: string;
  /** Every value the thumbs can stop at, in order. */
  steps: readonly number[];
  /** Missing means the end of the range, i.e. no limit on that side. */
  min?: number;
  max?: number;
  onChange: (min: number | undefined, max: number | undefined) => void;
  format: (value: number) => string;
};

/** Two thumbs on one line, for ranges such as age. */
export function RangeSlider({
  label,
  steps,
  min,
  max,
  onChange,
  format,
}: RangeSliderProps) {
  const { colors, spacing } = useAppTheme();
  const [width, setWidth] = useState(0);
  const end = steps.length - 1;
  const minIndex = min === undefined ? -1 : steps.indexOf(min);
  const maxIndex = max === undefined ? -1 : steps.indexOf(max);
  const low = minIndex < 0 ? 0 : minIndex;
  const high = maxIndex < 0 ? end : maxIndex;
  const step = width > THUMB ? (width - THUMB) / end : 0;
  const isAny = low === 0 && high === end;

  const change = (nextLow: number, nextHigh: number) => {
    if (nextLow === low && nextHigh === high) return;
    selectionHaptic();
    onChange(
      nextLow === 0 ? undefined : steps[nextLow],
      nextHigh === end ? undefined : steps[nextHigh],
    );
  };

  const lowText = format(steps[low] ?? 0);
  const highText = format(steps[high] ?? 0);

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="label" color={isAny ? "textMuted" : "primary"}>
          {isAny ? "Any" : `${lowText} to ${highText}`}
        </AppText>
      </View>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: TOUCH, justifyContent: "center" }}
      >
        <View
          style={{ height: 6, borderRadius: 3, backgroundColor: colors.border }}
        />
        <View
          style={{
            position: "absolute",
            left: low * step + THUMB / 2,
            width: (high - low) * step,
            height: 6,
            backgroundColor: colors.primary,
          }}
        />
        {/* At least one step apart, so the thumbs never cover each other fully. */}
        <Thumb
          label={`${label}, from`}
          valueText={lowText}
          index={low}
          step={step}
          onMove={(index) =>
            change(Math.max(0, Math.min(high - 1, index)), high)
          }
        />
        <Thumb
          label={`${label}, up to`}
          valueText={highText}
          index={high}
          step={step}
          onMove={(index) =>
            change(low, Math.min(end, Math.max(low + 1, index)))
          }
        />
      </View>
    </View>
  );
}
