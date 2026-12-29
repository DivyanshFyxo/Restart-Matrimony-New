import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { ProTip } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { toImageSource } from '@/utils/image';

type ProTipsProps = {
  tips: ProTip[];
  onPress: (tip: ProTip) => void;
};

export function ProTips({ tips, onPress }: ProTipsProps) {
  const { colors, spacing, radii, wp, scale } = useAppTheme();
  // Leave room for horizontal scroll: at least 2 cards fit, third partially visible.
  const cardW = Math.min(wp(88), scale(320));
  const cardH = scale(206);

  if (tips.length === 0) return null;

  return (
    <FlatList
      data={tips}
      keyExtractor={(t) => t.id}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={cardW + spacing.md}
      decelerationRate="fast"
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        gap: spacing.md,
        paddingRight: spacing.lg,
      }}
      renderItem={({ item }) => (
        <PressableScale
          onPress={() => onPress(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.description}`}
          style={{
            width: cardW,
            height: cardH,
            borderRadius: radii.md,
            overflow: 'hidden',
            backgroundColor: colors.skeleton,
          }}
        >
          <Image
            source={toImageSource(item.image)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="top"
            transition={250}
          />
          <LinearGradient
            colors={['transparent', 'rgba(12, 8, 20, 0.82)']}
            locations={[0.35, 1]}
            style={{ position: 'absolute', inset: 0 }}
          />
          <View style={{ position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, gap: spacing.xxs }}>
            <AppText variant="h3" color="textInverse" numberOfLines={2}>
              {item.title}
            </AppText>
            <AppText variant="caption" color="textInverse" numberOfLines={2} style={{ opacity: 0.9 }}>
              {item.description}
            </AppText>
          </View>
        </PressableScale>
      )}
    />
  );
}
