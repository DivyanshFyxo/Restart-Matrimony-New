import { useMemo } from 'react';
import { PixelRatio, Platform, StyleSheet, useWindowDimensions } from 'react-native';

/** The device size the design was made for (iPhone 14 / common Figma frame). */
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

/**
 * Limits for scaling.
 * - Small phones shrink a little, but never below 85%.
 * - Tablets and foldables grow a little, but never above 130%,
 *   so the layout does not look "zoomed in".
 */
const MIN_SCALE = 0.85;
const MAX_SCALE = 1.3;
const MAX_VERTICAL_SCALE = 1.2;

/** Screens with a short side of at least this many dp count as tablets. */
const TABLET_MIN_SHORT_SIDE = 600;
/** Screens with a short side below this many dp count as small phones. */
const SMALL_PHONE_MAX_SHORT_SIDE = 360;

/** On tablets, content should not stretch wider than this. */
const TABLET_CONTENT_MAX_WIDTH = 640;

/** Use as `maxFontSizeMultiplier` on `Text` so big system fonts do not break layouts. */
const MAX_FONT_SCALE = 1.3;

export type Breakpoint = 'compact' | 'regular' | 'large';

export type ScaleFn = (size: number, factor?: number) => number;

export type Metrics = {
  width: number;
  height: number;
  shortSide: number;
  longSide: number;
  isLandscape: boolean;
  isTablet: boolean;
  isSmallPhone: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  /** compact: phones, regular: large phones / small tablets, large: tablets. */
  breakpoint: Breakpoint;
  /** Horizontal scale factor (already clamped). */
  scale: number;
  /** Horizontal scale: widths, horizontal padding, icon boxes. */
  s: ScaleFn;
  /** Vertical scale: heights, vertical padding. */
  vs: ScaleFn;
  /** Moderate scale: gentle growth for most sizes (default choice). */
  ms: ScaleFn;
  /** Font scale: even gentler growth, and rounded to full pixels. */
  fs: ScaleFn;
  /** Max width for centered content (full width on phones). */
  contentMaxWidth: number;
  /** Thinnest visible line on this screen. */
  hairline: number;
  /** Pass to `maxFontSizeMultiplier` on `Text` / `TextInput`. */
  maxFontScale: number;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const round = (value: number) => PixelRatio.roundToNearestPixel(value);

/**
 * Pure function: builds all metrics for a given window size.
 * Easy to unit test, and used by `useMetrics`.
 */
export function getMetrics(width: number, height: number): Metrics {
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);

  // The scale is based on the SHORT side, so rotating the phone does not
  // change sizes, only the available space.
  const scale = clamp(shortSide / BASE_WIDTH, MIN_SCALE, MAX_SCALE);
  const verticalScale = clamp(
    longSide / BASE_HEIGHT,
    MIN_SCALE,
    MAX_VERTICAL_SCALE,
  );

  const s: ScaleFn = (size) => round(size * scale);
  const vs: ScaleFn = (size) => round(size * verticalScale);
  const ms: ScaleFn = (size, factor = 0.5) =>
    round(size + (size * scale - size) * factor);
  const fs: ScaleFn = (size, factor = 0.3) =>
    round(size + (size * scale - size) * factor);

  const isTablet = shortSide >= TABLET_MIN_SHORT_SIDE;
  const isSmallPhone = shortSide < SMALL_PHONE_MAX_SHORT_SIDE;

  const breakpoint: Breakpoint = isTablet
    ? 'large'
    : shortSide >= 410
      ? 'regular'
      : 'compact';

  return {
    width,
    height,
    shortSide,
    longSide,
    isLandscape: width > height,
    isTablet,
    isSmallPhone,
    isIOS: Platform.OS === 'ios',
    isAndroid: Platform.OS === 'android',
    breakpoint,
    scale,
    s,
    vs,
    ms,
    fs,
    contentMaxWidth: isTablet ? TABLET_CONTENT_MAX_WIDTH : width,
    hairline: StyleSheet.hairlineWidth,
    maxFontScale: MAX_FONT_SCALE,
  };
}

export function useMetrics(): Metrics {
  const { width, height } = useWindowDimensions();
  return useMemo(() => getMetrics(width, height), [width, height]);
}