import { StyleSheet, Text, type TextProps } from "react-native";

import type { ThemeColors } from "@/theme/colors";
import { scaledType, type TypographyVariant } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";

type ColorToken = keyof Pick<
  ThemeColors,
  | "text"
  | "textMuted"
  | "textInverse"
  | "primary"
  | "accent"
  | "danger"
  | "success"
>;

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: "left" | "center" | "right";
};

/**
 * Poppins is tall (ascender + descender is about 1.4x the font size).
 * iOS cuts the top of the text when lineHeight is smaller than that.
 */
const LINE_HEIGHT_RATIO = 1.5; // used when we must choose a lineHeight
const MIN_LINE_HEIGHT_RATIO = 1.4; // never go below this for variant lineHeights

/** Theme-aware text: responsive type ramp + semantic colour token, no hard-coded sizes or hex. */
export function AppText({
  variant = "body",
  color = "text",
  align,
  style,
  ...rest
}: AppTextProps) {
  const { colors, ms } = useAppTheme();

  const base = scaledType(variant, ms);
  const caller = StyleSheet.flatten(style) ?? {};

  const fontSize = caller.fontSize ?? base.fontSize ?? 14;

  let lineHeight: number;
  if (caller.lineHeight !== undefined) {
    // The caller chose a lineHeight on purpose: respect it.
    lineHeight = caller.lineHeight;
  } else if (caller.fontSize !== undefined) {
    // BUG FIX: the caller changed the font size (for example fontSize: ms(26))
    // but the variant's small lineHeight stayed. That mismatch clipped the text.
    lineHeight = Math.round(fontSize * LINE_HEIGHT_RATIO);
  } else {
    // Pure variant text: keep the variant's lineHeight, but never let it be too tight.
    lineHeight = Math.max(
      base.lineHeight ?? 0,
      Math.round(fontSize * MIN_LINE_HEIGHT_RATIO),
    );
  }

  return (
    <Text
      {...rest}
      style={[
        base,
        { color: colors[color] },
        align ? { textAlign: align } : null,
        style,
        { lineHeight },
      ]}
    />
  );
}
