import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { View } from "react-native";

type RevealProps = {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Renders children without any entrance animation.
 * Kept as a component so existing call sites (profile, home) continue to work,
 * but sections now appear immediately instead of staggering in.
 */
export function Reveal({ children, style }: RevealProps) {
  return <View style={style}>{children}</View>;
}
