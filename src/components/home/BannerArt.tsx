import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { useAppTheme } from '@/theme/useAppTheme';

/**
 * Placeholder artwork for promo banners (two chat bubbles + heart).
 * Replace by sending `illustration` from the API or exporting the Figma art to assets/.
 */
export function BannerArt({ size }: { size: number }) {
  const { colors } = useAppTheme();
  const bubble = size * 0.46;

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          width: size * 0.82,
          height: size * 0.82,
          borderRadius: size,
          backgroundColor: 'rgba(255,255,255,0.12)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: size * 0.06,
          top: size * 0.08,
          width: bubble,
          height: bubble,
          borderRadius: bubble * 0.32,
          borderBottomRightRadius: bubble * 0.06,
          backgroundColor: colors.textInverse,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="heart" size={bubble * 0.52} color={colors.primary} />
      </View>
      <View
        style={{
          position: 'absolute',
          right: size * 0.04,
          bottom: size * 0.12,
          width: bubble * 0.92,
          height: bubble * 0.72,
          borderRadius: bubble * 0.26,
          borderBottomLeftRadius: bubble * 0.06,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="chatbubble-ellipses" size={bubble * 0.4} color={colors.textInverse} />
      </View>
      <Ionicons
        name="sparkles"
        size={size * 0.16}
        color={colors.textInverse}
        style={{ position: 'absolute', right: size * 0.1, top: size * 0.06, opacity: 0.85 }}
      />
    </View>
  );
}
