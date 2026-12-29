import { useMemo } from "react";

import { useAppTheme } from "@/theme/useAppTheme";

export type MeterPalette = {
  background: string;
  card: string;
  cardBorder: string;
  track: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  /** Bars, dial needle and buttons. */
  accent: string;
  /** Text and tiles: purple for strengths, coral for what needs care. */
  goodText: string;
  goodSoft: string;
  careText: string;
  careSoft: string;
  /** Top of the screen, and heart pieces that are not filled yet. */
  hero: string;
  heroEmpty: string;
  /** Speech bubble that carries the score. */
  bubble: string;

  skeleton: string;
  /** Two people on one chart: you, then them. */
  you: string;
  them: string;
};

/** The app's own colors plus the few the charts need, readable in both themes. */
export function useMeterColors(): MeterPalette {
  const { colors, isDark } = useAppTheme();
  return useMemo(
    () => ({
      background: colors.surface,
      card: colors.card,
      cardBorder: colors.cardBorder,
      track: colors.border,
      textPrimary: colors.text,
      textSecondary: isDark ? "#D8CFE3" : "#4A4A4A",
      textMuted: isDark ? colors.textMuted : "#737373",
      accent: colors.primary,
      goodText: isDark ? "#BFA2FF" : "#6D2FE0",
      goodSoft: isDark ? colors.accentSoft : "#EFE7FF",
      careText: isDark ? "#FF9A9C" : "#C2353B",
      careSoft: isDark ? colors.primarySoft : "#FFE9E8",
      hero: isDark ? "#2A1B33" : "#FFE9E8",
      heroEmpty: isDark ? "#443052" : "#FFFFFF",
      bubble: "#6D2FE0",
      skeleton: colors.skeleton,
      you: colors.primary,
      them: isDark ? "#A57CFF" : colors.accent,
    }),
    [colors, isDark],
  );
}
