import { useState } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

/**
 * Drop-in Pressable replacement that tracks pressed state internally.
 *
 * NativeWind does not call the `style={({ pressed }) => ...}` function,
 * so using it breaks press feedback. This component uses onPressIn/onPressOut
 * instead, which works correctly with NativeWind.
 *
 * Usage:
 *   <PressableOpacity pressedOpacity={0.6} onPress={...}>
 *   <PressableOpacity style={styles.card} pressedOpacity={0.88} pressedScale={0.97} onPress={...}>
 */
interface PressableOpacityProps extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  /** Opacity when pressed. Default: 0.7 */
  pressedOpacity?: number;
  /** Scale when pressed. Omit for no scale change. */
  pressedScale?: number;
}

export function PressableOpacity({
  style,
  pressedOpacity = 0.7,
  pressedScale,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: PressableOpacityProps) {
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        pressed && {
          opacity: pressedOpacity,
          ...(pressedScale !== undefined && {
            transform: [{ scale: pressedScale }],
          }),
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
