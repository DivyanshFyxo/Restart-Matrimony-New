import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme/useAppTheme';

/** Real Liquid Glass needs iOS 26+. Everything else gets the plain fallback. */
const HAS_LIQUID_GLASS = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type GlassSurfaceProps = {
  radius: number;
  /** True when it sits on a photo: dark glass, so white icons stay readable. */
  onPhoto?: boolean;
};

/**
 * Glass background that fills its parent. Do not fade the parent with
 * `opacity`: iOS stops drawing the glass. Use scale for press feedback.
 */
export function GlassSurface({ radius, onPhoto = false }: GlassSurfaceProps) {
  const { colors, isDark } = useAppTheme();

  const shape = {
    borderRadius: radius,
    borderWidth: onPhoto ? StyleSheet.hairlineWidth : 1,
    borderColor: onPhoto ? 'rgba(255,255,255,0.35)' : colors.cardBorder,
  };

  if (HAS_LIQUID_GLASS) {
    return (
      <GlassView
        pointerEvents="none"
        glassEffectStyle="regular"
        colorScheme={onPhoto || isDark ? 'dark' : 'light'}
        style={[StyleSheet.absoluteFill, shape]}
      />
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        shape,
        { backgroundColor: onPhoto ? 'rgba(20,16,28,0.5)' : colors.card },
      ]}
    />
  );
}
