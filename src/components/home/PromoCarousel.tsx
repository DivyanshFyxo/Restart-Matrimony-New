import { Image, type ImageSource } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { View, type ListRenderItem, Pressable } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

import { PaginationDots } from "@/components/onboarding/PaginationDots";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import type { Banner } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";
import { toImageSource } from "@/utils/image";
import {
  bannerChat,
  bannerHoroscope,
  bannerInterest,
  bannerPremium,
  bannerRings,
  bannerSearch,
  bannerVerify,
} from "@assets/index";

const AUTO_ADVANCE_MS = 5000;

const ART = {
  verify: bannerVerify,
  chat: bannerChat,
  premium: bannerPremium,
  interest: bannerInterest,
  rings: bannerRings,
  search: bannerSearch,
  horoscope: bannerHoroscope,
} as const;

type ArtKey = keyof typeof ART;

/** Which picture belongs to which banner action. Add your own actions here. */
const ART_BY_ACTION: Record<string, ArtKey> = {
  verify: "verify",
  kyc: "verify",
  chat: "chat",
  message: "chat",
  upgrade: "premium",
  premium: "premium",
  interest: "interest",
  interests: "interest",
  match: "rings",
  matches: "rings",
  search: "search",
  explore: "search",
  horoscope: "horoscope",
  kundli: "horoscope",
};

/** Small label shown above the title. */
const TAG_BY_ACTION: Record<string, string> = {
  verify: "Verification",
  kyc: "Verification",
  chat: "Conversations",
  message: "Conversations",
  upgrade: "Premium",
  premium: "Premium",
  interest: "Interests",
  interests: "Interests",
  match: "Matches",
  matches: "Matches",
  search: "Discover",
  explore: "Discover",
  horoscope: "Kundli",
  kundli: "Kundli",
};

const FALLBACK_ORDER: ArtKey[] = ["rings", "search", "interest", "horoscope"];

function pickArt(banner: Banner, index: number): ImageSource {
  if (banner.illustration !== undefined)
    return toImageSource(banner.illustration);
  const key =
    ART_BY_ACTION[String(banner.action)] ??
    FALLBACK_ORDER[index % FALLBACK_ORDER.length];
  return ART[key];
}

const DEFAULT_BANNERS: Banner[] = [
  {
    id: "default-welcome",
    title: "Get verified, get noticed",
    description:
      "Verified profiles earn more trust and receive more interests from serious members.",
    ctaLabel: "Verify Profile",
    action: "verify",
  },
  {
    id: "default-chat",
    title: "Start a meaningful conversation",
    description:
      "Connect with verified members and take the next step with confidence.",
    ctaLabel: "Explore Matches",
    action: "chat",
  },
  {
    id: "default-upgrade",
    title: "Unlock Premium",
    description: "See who likes you, get more visibility and connect faster.",
    ctaLabel: "Upgrade Now",
    action: "upgrade",
  },
];

type SlideProps = {
  item: Banner;
  index: number;
  width: number;
  height: number;
  artSize: number;
  scrollX: SharedValue<number>;
  reduceMotion: boolean;
  onAction: (banner: Banner) => void;
};

/** One banner. The picture slides a little slower than the card, which gives a soft depth effect. */
const BannerSlide = memo(function BannerSlide({
  item,
  index,
  width,
  height,
  artSize,
  scrollX,
  reduceMotion,
  onAction,
}: SlideProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const tag = TAG_BY_ACTION[String(item.action)];

  const artStyle = useAnimatedStyle(() => {
    if (reduceMotion) return {};
    const shift = interpolate(
      scrollX.get(),
      [(index - 1) * width, index * width, (index + 1) * width],
      [width * 0.18, 0, -width * 0.18],
      Extrapolation.CLAMP,
    );
    return { transform: [{ translateX: shift }] };
  });

  // Subtle scale effect on the active card
  const contentStyle = useAnimatedStyle(() => {
    if (reduceMotion) return {};
    const scale = interpolate(
      scrollX.get(),
      [(index - 1) * width, index * width, (index + 1) * width],
      [0.96, 1, 0.96],
      Extrapolation.CLAMP,
    );
    return { transform: [{ scale }] };
  });

  const buttonPressScale = useSharedValue(1);
  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonPressScale.get() }],
  }));

  return (
    <View
      style={{
        width,
        height,
        backgroundColor: colors.accent,
        overflow: "hidden",
        paddingHorizontal: spacing.lg,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      {/* Rich gradient overlay for depth */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          "rgba(255,255,255,0.16)",
          "rgba(255,255,255,0.02)",
          "rgba(0,0,0,0.22)",
        ]}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />

      {/* Decorative circles */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -ms(70),
          left: -ms(50),
          width: ms(180),
          height: ms(180),
          borderRadius: ms(90),
          backgroundColor: "rgba(255,255,255,0.08)",
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: -ms(90),
          right: ms(60),
          width: ms(200),
          height: ms(200),
          borderRadius: ms(100),
          backgroundColor: "rgba(255,255,255,0.06)",
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: ms(40),
          right: ms(20),
          width: ms(60),
          height: ms(60),
          borderRadius: ms(30),
          backgroundColor: "rgba(255,255,255,0.05)",
        }}
      />

      <Animated.View
        style={[
          { flex: 1, paddingRight: spacing.sm, gap: spacing.xs },
          contentStyle,
        ]}
      >
        {tag ? (
          <View
            style={{
              alignSelf: "flex-start",
              backgroundColor: "rgba(255,255,255,0.20)",
              borderRadius: radii.pill,
              paddingHorizontal: spacing.sm,
              paddingVertical: ms(4),
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.15)",
            }}
          >
            <AppText
              variant="caption"
              color="textInverse"
              style={{
                fontSize: ms(10),
                lineHeight: ms(14),
                letterSpacing: 0.5,
                textTransform: "uppercase",
              }}
            >
              {tag}
            </AppText>
          </View>
        ) : null}

        <AppText
          variant="h2"
          color="textInverse"
          numberOfLines={2}
          style={{ letterSpacing: -0.3 }}
        >
          {item.title}
        </AppText>
        <AppText
          variant="caption"
          color="textInverse"
          numberOfLines={3}
          style={{ opacity: 0.88, lineHeight: ms(18) }}
        >
          {item.description}
        </AppText>

        <Animated.View style={[{ marginTop: spacing.sm }, buttonStyle]}>
          <Pressable
            onPressIn={() => {
              buttonPressScale.set(withSpring(0.95, { damping: 15 }));
            }}
            onPressOut={() => {
              buttonPressScale.set(withSpring(1, { damping: 15 }));
            }}
            onPress={() => onAction(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.ctaLabel}: ${item.title}`}
          >
            <Button
              title={item.ctaLabel}
              variant="inverse"
              size="xs"
              shape="pill"
              fullWidth={false}
              textClassName="font-poppins-medium"
              onPress={() => onAction(item)}
            />
          </Pressable>
        </Animated.View>
      </Animated.View>

      {/* Picture sits on a cream circle so the warm colors stand out on purple */}
      <Animated.View
        style={[
          {
            width: artSize,
            height: artSize,
            alignItems: "center",
            justifyContent: "center",
          },
          artStyle,
        ]}
      >
        {/* Soft glow behind the circle */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            width: artSize * 1.05,
            height: artSize * 1.05,
            borderRadius: artSize * 0.525,
            backgroundColor: "rgba(253,246,237,0.12)",
          }}
        />
        <View
          style={{
            position: "absolute",
            width: artSize * 0.9,
            height: artSize * 0.9,
            borderRadius: artSize * 0.45,
            backgroundColor: "#FDF6ED",
            opacity: 0.96,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 6,
          }}
        />
        <Image
          source={pickArt(item, index)}
          style={{ width: artSize, height: artSize }}
          contentFit="contain"
          transition={200}
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </View>
  );
});

type PromoCarouselProps = {
  banners: Banner[];
  onAction: (banner: Banner) => void;
};

/** Full-bleed promo banners: swipeable, auto-advancing, with matching artwork and animated dots. */
export function PromoCarousel({ banners, onAction }: PromoCarouselProps) {
  const items = banners.length > 0 ? banners : DEFAULT_BANNERS;
  const { width, colors, scale, ms } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const listRef = useRef<Animated.FlatList<Banner>>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [interacting, setInteracting] = useState(false);

  const height = scale(204);
  const artSize = scale(158);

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
    ({ item, index: i }) => (
      <BannerSlide
        item={item}
        index={i}
        width={width}
        height={height}
        artSize={artSize}
        scrollX={scrollX}
        reduceMotion={reduceMotion}
        onAction={onAction}
      />
    ),
    [width, height, artSize, scrollX, reduceMotion, onAction],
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
        onScrollEndDrag={() => setInteracting(false)}
        onMomentumScrollEnd={(e) => {
          setInteracting(false);
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        getItemLayout={(_, i) => ({
          length: width,
          offset: width * i,
          index: i,
        })}
        // Accessibility: announce page changes
        accessibilityRole="adjustable"
        accessibilityLabel="Promotional banners"
        accessibilityValue={{
          text: `Banner ${index + 1} of ${items.length}`,
        }}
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
