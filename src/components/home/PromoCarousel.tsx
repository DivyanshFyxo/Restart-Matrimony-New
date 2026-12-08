import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, type ListRenderItem } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue, useReducedMotion } from 'react-native-reanimated';

import { PaginationDots } from '@/components/onboarding/PaginationDots';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import type { Banner } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { toImageSource } from '@/utils/image';

import { BannerArt } from './BannerArt';

const AUTO_ADVANCE_MS = 5000;

const DEFAULT_BANNERS: Banner[] = [
  {
    id: 'default-welcome',
    title: 'Find Your Perfect Match',
    description: 'Complete your profile to get better recommendations and more meaningful connections.',
    ctaLabel: 'Complete Profile',
    action: 'verify',
  },
  {
    id: 'default-chat',
    title: 'Start a Meaningful Conversation',
    description: 'Connect with verified members and take the next step with confidence.',
    ctaLabel: 'Explore Matches',
    action: 'chat',
  },
  {
    id: 'default-upgrade',
    title: 'Unlock Premium Features',
    description: 'See who likes you, get more visibility, and make faster connections.',
    ctaLabel: 'Upgrade Now',
    action: 'upgrade',
  },
];

type PromoCarouselProps = {
  banners: Banner[];
  onAction: (banner: Banner) => void;
};

/** Full-bleed purple promo banners: swipeable, auto-advancing, with animated dots. */
export function PromoCarousel({ banners, onAction }: PromoCarouselProps) {
  const items = banners.length > 0 ? banners : DEFAULT_BANNERS;
  const { width, colors, spacing, scale, ms } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const listRef = useRef<Animated.FlatList<Banner>>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [interacting, setInteracting] = useState(false);

  const height = scale(196);
  const artSize = scale(150);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.set(e.contentOffset.x);
  });

  // Auto-advance, paused while the user is touching the carousel.
  useEffect(() => {
    if (reduceMotion || interacting || items.length < 2) return;
    const id = setTimeout(() => {
      const next = (index + 1) % items.length;
      listRef.current?.scrollToOffset({ offset: next * width, animated: true });
      setIndex(next);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(id);
  }, [index, interacting, items.length, width, reduceMotion]);

  const renderItem: ListRenderItem<Banner> = useCallback(
    ({ item }) => (
      <View
        style={{
          width,
          height,
          backgroundColor: colors.accent,
          paddingHorizontal: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1, paddingRight: spacing.sm, gap: spacing.xs }}>
          <AppText variant="h2" color="textInverse" numberOfLines={3}>
            {item.title}
          </AppText>
          <AppText variant="caption" color="textInverse" numberOfLines={3} style={{ opacity: 0.85 }}>
            {item.description}
          </AppText>
          <View style={{ marginTop: spacing.sm }}>
            <Button
              title={item.ctaLabel}
              variant="inverse"
              size="xs"
              shape="pill"
              fullWidth={false}
              textClassName="font-poppins-medium"
              onPress={() => onAction(item)}
            />
          </View>
        </View>
        {item.illustration !== undefined ? (
          <Image
            source={toImageSource(item.illustration)}
            style={{ width: artSize, height: artSize }}
            contentFit="contain"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <BannerArt size={artSize} />
        )}
      </View>
    ),
    [width, height, colors.accent, spacing, artSize, onAction],
  );

  if (items.length === 0) return null;

  return (
    <View>
      <Animated.FlatList
        ref={listRef}
        data={items}
        keyExtractor={(b) => b.id}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setInteracting(true)}
        onMomentumScrollEnd={(e) => {
          setInteracting(false);
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
      />
      <View style={{ paddingVertical: ms(10) }}>
        <PaginationDots
          count={items.length}
          pageWidth={width}
          scrollX={scrollX}
          activeColor={colors.dotActive}
          inactiveColor={colors.dotInactive}
        />
      </View>
    </View>
  );
}
