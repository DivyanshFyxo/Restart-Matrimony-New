import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Button } from '@/components/ui/Button';
import { CurvedSheetTop } from '@/components/onboarding/CurvedSheetTop';
import { PaginationDots } from '@/components/onboarding/PaginationDots';
import { ParallaxImage } from '@/components/onboarding/ParallaxImage';
import { SlideCaption } from '@/components/onboarding/SlideCaption';
import { ONBOARDING_SLIDES } from '@/components/onboarding/slides';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useOnboardingStore } from '@/store/onboardingStore';

const LAST_INDEX = ONBOARDING_SLIDES.length - 1;
const CAPTION_HEIGHT = 120;

export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = useColorScheme() === 'dark';
  const completeOnboarding = useOnboardingStore((s) => s.complete);

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [, setSheetBodyHeight] = useState(Math.round(height * 0.32));
  const finishing = useRef(false);

  const isLast = index === LAST_INDEX;

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  const handlePageChange = useCallback((next: number) => {
    setIndex(next);
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
  }, []);

  useAnimatedReaction(
    () => Math.min(LAST_INDEX, Math.max(0, Math.round(scrollX.get() / width))),
    (current, previous) => {
      if (previous !== null && current !== previous) scheduleOnRN(handlePageChange, current);
    },
  );

  const goTo = useCallback(
    (page: number) => {
      // Update label/counter immediately; the scroll reaction confirms it when the swipe lands.
      setIndex(page);
      scrollRef.current?.scrollTo({ x: page * width, animated: true });
    },
    [scrollRef, width],
  );

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // The root guard swaps (onboarding) for (auth) as soon as the flag flips.
    void completeOnboarding();
  }, [completeOnboarding]);

  const handleNext = () => {
    if (isLast) finish();
    else goTo(index + 1);
  };

  // Android back steps through slides before leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index === 0) return false;
      goTo(index - 1);
      return true;
    });
    return () => sub.remove();
  }, [index, goTo]);

  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollX.get(),
      [(LAST_INDEX - 1) * width, (LAST_INDEX - 0.4) * width],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  // Photo runs under the curved sheet so the arc always sits on the image.
  const imageHeight = height;
  // const imageHeight = height - sheetBodyHeight + 2;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={StyleSheet.absoluteFill}
      >
        {ONBOARDING_SLIDES.map((slide, i) => (
          <View
            key={slide.key}
            style={{ width, height }}
            accessible
            accessibilityLabel={`${slide.title}. Page ${i + 1} of ${ONBOARDING_SLIDES.length}`}
          >
            <ParallaxImage source={slide.image} index={i} width={width} height={imageHeight} scrollX={scrollX} />
          </View>
        ))}
      </Animated.ScrollView>

      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 110 }}
      />

      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: insets.top + 10, left: 0, right: 0 }}
        className="flex-row items-center justify-between px-6"
      >
        <Animated.View key={index} entering={FadeInDown.duration(260)}>
          <Text
            className="font-poppins-medium text-[12px] text-white"
            accessibilityLabel={`Page ${index + 1} of ${ONBOARDING_SLIDES.length}`}
          >
            {index + 1}/{ONBOARDING_SLIDES.length}
          </Text>
        </Animated.View>

        <Animated.View style={skipStyle} pointerEvents={isLast ? 'none' : 'auto'}>
          <Pressable
            onPress={finish}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            className="py-1 pl-4 active:opacity-60"
          >
            <Text className="font-poppins-medium text-[12px] text-white">Skip</Text>
          </Pressable>
        </Animated.View>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <CurvedSheetTop width={width} color={colors.background} />
        <View
          pointerEvents="box-none"
          onLayout={(e) => setSheetBodyHeight(Math.round(e.nativeEvent.layout.height))}
          style={{ marginTop: -1, backgroundColor: colors.background, paddingBottom: insets.bottom + 18 }}
          className="px-8"
        >
          <View pointerEvents="none" style={{ height: CAPTION_HEIGHT }}>
            {ONBOARDING_SLIDES.map((slide, i) => (
              <SlideCaption
                key={slide.key}
                index={i}
                title={slide.title}
                description={slide.description}
                pageWidth={width}
                scrollX={scrollX}
              />
            ))}
          </View>

          <View style={{ width: width * 0.74, alignSelf: 'center' }} className="mt-6">
            <Button
              title={isLast ? 'Get Started' : 'Next'}
              onPress={handleNext}
              shape="rounded"
              elevated
              textClassName="font-poppins-semibold"
              accessibilityHint={isLast ? 'Finishes onboarding' : 'Shows the next slide'}
            />
          </View>

          <View className="mt-7">
            <PaginationDots
              count={ONBOARDING_SLIDES.length}
              pageWidth={width}
              scrollX={scrollX}
              activeColor={isDark ? '#FFFFFF' : '#101828'}
              inactiveColor={isDark ? '#4A3A55' : '#D0D5DD'}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
