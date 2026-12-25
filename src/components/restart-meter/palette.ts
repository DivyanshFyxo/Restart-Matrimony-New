import { useAppTheme } from "@/theme/useAppTheme";

export type MeterPalette = {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  orbA: string;
  orbB: string;
  orbC: string;

  glass: string;
  glassStrong: string;
  glassEdge: string;
  glassSheen: string;
  glassSheenSoft: string;
  border: string;
  track: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  bodyText: string;

  accent: string;
  accentSoft: string;
  accentDeep: string;
  good: string;
  info: string;
  warn: string;
  bad: string;

  insetBg: string;
  insetBorder: string;
  iconChipBg: string;
  iconChipFg: string;
  growthBg: string;
  growthBorder: string;
  considerBg: string;
  considerBorder: string;
  strongWarnText: string;

  skeleton: string;
  footerBg: string;
  gaugeDot: string;
  scoreShadow: string;
  ctaBg: string;
  ctaFg: string;
  /** Two-person series on the radar: you, then them. */
  you: string;
  them: string;
};

/** Immersive dark meter (the original look). */
const DARK_METER: MeterPalette = {
  bgTop: "#0A0518",
  bgMid: "#150A2E",
  bgBottom: "#2A1150",
  orbA: "#7C3AED",
  orbB: "#FD595C",
  orbC: "#8944FF",

  glass: "rgba(255,255,255,0.055)",
  glassStrong: "rgba(255,255,255,0.09)",
  glassEdge: "rgba(255,255,255,0.14)",
  glassSheen: "rgba(255,255,255,0.07)",
  glassSheenSoft: "rgba(255,255,255,0.02)",
  border: "rgba(255,255,255,0.1)",
  track: "rgba(255,255,255,0.08)",

  textPrimary: "#FFFFFF",
  textSecondary: "rgba(255,255,255,0.74)",
  textMuted: "rgba(255,255,255,0.48)",
  bodyText: "rgba(255,255,255,0.86)",

  accent: "#C084FC",
  accentSoft: "#E9D5FF",
  accentDeep: "#2E1065",
  good: "#4ADE80",
  info: "#38BDF8",
  warn: "#FBBF24",
  bad: "#F87171",

  insetBg: "rgba(0,0,0,0.14)",
  insetBorder: "rgba(255,255,255,0.08)",
  iconChipBg: "rgba(255,255,255,0.08)",
  iconChipFg: "rgba(255,255,255,0.75)",
  growthBg: "rgba(251,191,36,0.08)",
  growthBorder: "rgba(251,191,36,0.16)",
  considerBg: "rgba(192,132,252,0.08)",
  considerBorder: "rgba(192,132,252,0.16)",
  strongWarnText: "#FDE68A",

  skeleton: "rgba(255,255,255,0.08)",
  footerBg: "rgba(10,5,24,0.92)",
  gaugeDot: "#FFFFFF",
  scoreShadow: "rgba(0,0,0,0.35)",
  ctaBg: "#FFFFFF",
  ctaFg: "#2E1065",
  you: "#A879FF",
  them: "#FF7A7C",
};

/** Soft lavender meter for light mode. */
const LIGHT_METER: MeterPalette = {
  bgTop: "#FBF9FF",
  bgMid: "#F4EEFF",
  bgBottom: "#EADFFF",
  orbA: "#A78BFA",
  orbB: "#FD8F91",
  orbC: "#C4A6FF",

  glass: "rgba(255,255,255,0.72)",
  glassStrong: "rgba(255,255,255,0.9)",
  glassEdge: "rgba(109,40,217,0.14)",
  glassSheen: "rgba(255,255,255,0.65)",
  glassSheenSoft: "rgba(137,68,255,0.02)",
  border: "rgba(46,16,101,0.1)",
  track: "rgba(46,16,101,0.1)",

  textPrimary: "#1A1020",
  textSecondary: "rgba(26,16,32,0.72)",
  textMuted: "rgba(26,16,32,0.5)",
  bodyText: "rgba(26,16,32,0.82)",

  accent: "#7C3AED",
  accentSoft: "#6D28D9",
  accentDeep: "#2E1065",
  good: "#059669",
  info: "#0284C7",
  warn: "#B45309",
  bad: "#DC2626",

  insetBg: "rgba(124,58,237,0.05)",
  insetBorder: "rgba(46,16,101,0.08)",
  iconChipBg: "rgba(46,16,101,0.06)",
  iconChipFg: "rgba(26,16,32,0.62)",
  growthBg: "rgba(180,83,9,0.08)",
  growthBorder: "rgba(180,83,9,0.2)",
  considerBg: "rgba(124,58,237,0.08)",
  considerBorder: "rgba(124,58,237,0.2)",
  strongWarnText: "#92400E",

  skeleton: "rgba(46,16,101,0.08)",
  footerBg: "rgba(251,249,255,0.96)",
  gaugeDot: "#FFFFFF",
  scoreShadow: "transparent",
  ctaBg: "#7C3AED",
  ctaFg: "#FFFFFF",
  you: "#7C3AED",
  them: "#E8474A",
};

export function useMeterColors(): MeterPalette {
  const { isDark } = useAppTheme();
  return isDark ? DARK_METER : LIGHT_METER;
}
