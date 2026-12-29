import { View } from "react-native";

import { useMeterColors } from "./palette";

const BLOCKS = 10;

/** 0–100 as ten blocks; the last one fills partly. */
export function MeterBar({
  value,
  color,
  track,
  height = 8,
}: {
  value: number;
  color?: string;
  track?: string;
  height?: number;
}) {
  const C = useMeterColors();
  const filled = (Math.max(0, Math.min(100, value)) / 100) * BLOCKS;
  return (
    <View style={{ flexDirection: "row", gap: 3 }}>
      {Array.from({ length: BLOCKS }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height,
            borderRadius: 3,
            overflow: "hidden",
            backgroundColor: track ?? C.track,
          }}
        >
          <View
            style={{
              width: `${Math.max(0, Math.min(1, filled - i)) * 100}%`,
              height: "100%",
              backgroundColor: color ?? C.accent,
            }}
          />
        </View>
      ))}
    </View>
  );
}
