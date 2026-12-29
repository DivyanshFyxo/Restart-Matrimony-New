import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, type ImageSource } from "expo-image";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { View, type ListRenderItem } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { PaginationDots } from "@/components/onboarding/PaginationDots";
import { AppText } from "@/components/ui/AppText";
import { Doodle } from "@/components/ui/Doodle";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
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

function pickArt(banner: Banner, index: number): ImageSource | number {
  const custom = toImageSource(banner.illustration);
  if (custom !== undefined) return custom;
  const key =
    ART_BY_ACTION[String(banner.action)] ??
    FALLBACK_ORDER[index % FALLBACK_ORDER.length] ??
    "rings";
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
    action: "match",
  },
  {
    id: "default-upgrade",
    title: "Unlock Premium",
    description: "Unlimited swipes, chats and Matchmaker AI, with no ads.",
    ctaLabel: "Upgrade Now",
    action: "upgrade",
  },
];

/** The logo's purple and coral, as in the sidebar. Same in light and dark mode. */
const BANNER = {
  background: "#6D2FE0",
  heart: "#FD595C",
  tag: "#FFD0C4",
  title: "#FFFFFF",
  body: "#EBE1FF",
  buttonText: "#5A22C4",
  dot: "rgba(255,255,255,0.4)",
} as const;

/** Portrait in a white frame, tilted like a photo on a table. */
function Portrait({
  name,
  width,
  tilt,
}: {
  name: "portrait-woman" | "portrait-man";
  width: number;
  tilt: number;
}) {
  return (
    <View
      style={{
        padding: 5,
        borderRadius: 18,
        backgroundColor: "#fff",
        transform: [{ rotate: `${tilt}deg` }],
      }}
    >
      <View style={{ borderRadius: 13, overflow: "hidden" }}>
        <Doodle name={name} width={width} />
      </View>
    </View>
  );
}

/** Drawn scene for the app's own banners; other banners keep their picture. */
function BannerScene({
  banner,
  index,
  size,
}: {
  banner: Banner;
  index: number;
  size: number;
}) {
  const art = ART_BY_ACTION[String(banner.action)];
  if (banner.illustration === undefined && art === "verify") {
    return (
      <View>
        <Portrait name="portrait-woman" width={size * 0.66} tilt={5} />
        <View
          style={{
            position: "absolute",
            left: -size * 0.16,
            bottom: -size * 0.06,
          }}
        >
          <Doodle name="badge" width={size * 0.4} />
        </View>
      </View>
    );
  }
  if (
    banner.illustration === undefined &&
    (art === "chat" || art === "rings")
  ) {
    return (
      <View style={{ width: size, height: size }}>
        <View style={{ position: "absolute", left: 0, top: size * 0.24 }}>
          <Portrait name="portrait-woman" width={size * 0.44} tilt={-7} />
        </View>
        <View style={{ position: "absolute", right: 0, top: size * 0.34 }}>
          <Portrait name="portrait-man" width={size * 0.44} tilt={7} />
        </View>
        <View style={{ position: "absolute", left: size * 0.34, top: 0 }}>
          <Doodle name="chat" width={size * 0.36} />
        </View>
      </View>
    );
  }
  if (banner.illustration === undefined && art === "premium") {
    return (
      <View style={{ transform: [{ rotate: "6deg" }] }}>
        <Doodle name="crown" width={size} />
      </View>
    );
  }
  return (
    <Image
      source={pickArt(banner, index)}
      style={{ width: size, height: size }}
      contentFit="contain"
      transition={200}
      accessibilityIgnoresInvertColors
    />
  );
}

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

/** One banner. The picture slides a little slower than the page, which gives a soft depth effect. */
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
  const { spacing, radii, ms } = useAppTheme();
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

  return (
    <View
      style={{
        width,
        height,
        overflow: "hidden",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.lg,
        backgroundColor: BANNER.background,
      }}
    >
      {/* Coral heart behind the picture, running off the edge */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          right: -height * 0.2,
          top: height * 0.03,
        }}
      >
        <Ionicons
          name="heart"
          size={height * 0.88}
          color={BANNER.heart}
        />
      </View>

      <View style={{ flex: 1, paddingRight: spacing.md, gap: spacing.xs }}>
        {tag ? (
          <AppText
            variant="label"
            style={{ color: BANNER.tag }}
          >
            {tag}
          </AppText>
        ) : null}
        <AppText variant="h2" numberOfLines={3} style={{ color: BANNER.title }}>
          {item.title}
        </AppText>
        <AppText
          variant="caption"
          numberOfLines={3}
          style={{ color: BANNER.body }}
        >
          {item.description}
        </AppText>
        <PressableOpacity
          onPress={() => onAction(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.ctaLabel}: ${item.title}`}
          style={{
            alignSelf: "flex-start",
            marginTop: spacing.sm,
            minHeight: ms(38),
            justifyContent: "center",
            paddingHorizontal: spacing.lg,
            borderRadius: radii.pill,
            backgroundColor: "#FFFFFF",
          }}
        >
          <AppText variant="label" style={{ color: BANNER.buttonText }}>
            {item.ctaLabel}
          </AppText>
        </PressableOpacity>
      </View>

      <Animated.View
        style={[
          { width: artSize, alignItems: "center", justifyContent: "center" },
          artStyle,
        ]}
      >
        <BannerScene banner={item} index={index} size={artSize} />
      </Animated.View>
    </View>
  );
});

type PromoCarouselProps = {
  banners: Banner[];
  onAction: (banner: Banner) => void;
};

/** Full-width promo banners: swipeable, auto-advancing, with matching artwork and animated dots. */
export function PromoCarousel({ banners, onAction }: PromoCarouselProps) {
  const items = banners.length > 0 ? banners : DEFAULT_BANNERS;
  const { width, scale, spacing } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const listRef = useRef<Animated.FlatList<Banner>>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [interacting, setInteracting] = useState(false);

  const height = scale(252);
  const artSize = scale(142);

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
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 0, right: 0, bottom: spacing.md }}
      >
        <PaginationDots
          count={items.length}
          pageWidth={width}
          scrollX={scrollX}
          activeColor={BANNER.title}
          inactiveColor={BANNER.dot}
        />
      </View>
    </View>
  );
}
