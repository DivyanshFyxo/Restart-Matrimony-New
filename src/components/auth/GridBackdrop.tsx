import { StyleSheet, useColorScheme, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';

const COLS = 6;
const ROWS = 6;

/** Decorative staircase of outlined tiles in the top-right corner, as in the Figma auth screens. */
export function GridBackdrop() {
  const { width } = useWindowDimensions();
  const isDark = useColorScheme() === 'dark';
  const cell = Math.round(width * 0.115);
  const offsetY = -cell * 0.35;
  const stroke = isDark ? '#3B2A44' : '#DCCEF6';

  const tiles: { key: string; x: number; y: number; opacity: number }[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const distance = col + row * 1.35;
      if (distance > 5.2) continue;
      tiles.push({
        key: `${row}-${col}`,
        x: width - (col + 1) * cell + cell * 0.3,
        y: offsetY + row * cell,
        opacity: Math.max(0.15, 1 - distance / 6),
      });
    }
  }

  return (
    <Animated.View entering={FadeIn.duration(600)} pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={cell * ROWS}>
        {tiles.map((t) => (
          <Rect
            key={t.key}
            x={t.x + 0.5}
            y={t.y + 0.5}
            width={cell - 1}
            height={cell - 1}
            rx={4}
            fill="none"
            stroke={stroke}
            strokeWidth={1}
            opacity={t.opacity}
          />
        ))}
      </Svg>
    </Animated.View>
  );
}
