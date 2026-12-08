import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Logo } from '@/components/brand/Logo';
import {
  CoralRing,
  HeartBadge,
  PurpleRing,
  RING_RADIUS,
  RING_VIEW,
  SendBadge,
} from '@/components/brand/OrbitBadges';
import { Wordmark } from '@/components/brand/Wordmark';
import { useThemeColors } from '@/hooks/useThemeColors';
import { OrbitRing } from './OrbitRing';

type AnimatedSplashProps = {
  ready: boolean;
  onFinish: () => void;
};

/** Figma frame is 428pt wide; everything is laid out in those units and scaled. */
const DESIGN_WIDTH = 428;
const DESIGN_HEIGHT = 926;
const MIN_VISIBLE_MS = 2400;
const REDUCED_MOTION_MS = 700;

export function AnimatedSplash({ ready, onFinish }: AnimatedSplashProps) {
  const { width, height } = useWindowDimensions();
  const colors = useThemeColors();
  const reduceMotion = useReducedMotion();
  const s = width / DESIGN_WIDTH;

  const ringAppear = useSharedValue(0);
  const rotation = useSharedValue(0);
  const badgeIn = useSharedValue(0);
  const pulse = useSharedValue(0);
  const logoIn = useSharedValue(0);
  const heartbeat = useSharedValue(1);
  const wordIn = useSharedValue(0);
  const exit = useSharedValue(0);

  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (reduceMotion) {
      const fade = { duration: 300 };
      ringAppear.set(withTiming(1, fade));
      badgeIn.set(withTiming(1, fade));
      logoIn.set(withTiming(1, fade));
      wordIn.set(withTiming(1, fade));
      const t = setTimeout(() => setIntroDone(true), REDUCED_MOTION_MS);
      return () => clearTimeout(t);
    }

    ringAppear.set(withDelay(100, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
    rotation.set(withRepeat(withTiming(360, { duration: 14_000, easing: Easing.linear }), -1, false));
    logoIn.set(withDelay(250, withSpring(1, { damping: 11, stiffness: 110, mass: 0.9 })));
    wordIn.set(withDelay(750, withTiming(1, { duration: 700, easing: Easing.out(Easing.exp) })));
    badgeIn.set(withDelay(950, withSpring(1, { damping: 9, stiffness: 170 })));
    pulse.set(
      withDelay(1300, withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false)),
    );
    heartbeat.set(
      withDelay(
        1500,
        withRepeat(
          withSequence(
            withTiming(1.09, { duration: 150, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 150 }),
            withTiming(1.05, { duration: 130, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 520 }),
          ),
          -1,
          false,
        ),
      ),
    );

    const t = setTimeout(() => setIntroDone(true), MIN_VISIBLE_MS);
    return () => {
      clearTimeout(t);
      cancelAnimation(rotation);
      cancelAnimation(pulse);
      cancelAnimation(heartbeat);
    };
  }, [reduceMotion, ringAppear, rotation, logoIn, wordIn, badgeIn, pulse, heartbeat]);

  useEffect(() => {
    if (!ready || !introDone) return;
    exit.set(
      withTiming(1, { duration: reduceMotion ? 250 : 550, easing: Easing.inOut(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(onFinish);
      }),
    );
  }, [ready, introDone, reduceMotion, exit, onFinish]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.get(),
  }));

  const ringsStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(exit.get(), [0, 1], [1, 1.12]) }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, logoIn.get()),
    transform: [
      { translateY: interpolate(logoIn.get(), [0, 1], [14, 0]) },
      {
        scale:
          interpolate(logoIn.get(), [0, 1], [0.6, 1]) *
          heartbeat.get() *
          interpolate(exit.get(), [0, 1], [1, 1.18]),
      },
    ],
  }));

  const markWidth = 82 * s;
  const wordWidth = 150 * s;

  // Reveal the wordmark from the centre outwards, like a curtain opening.
  const wordClipStyle = useAnimatedStyle(() => ({
    width: wordWidth * wordIn.get(),
    opacity: wordIn.get(),
    transform: [{ translateY: interpolate(wordIn.get(), [0, 1], [8, 0]) }],
  }));

  const ringRadius = RING_RADIUS * s;
  const ringSize = RING_VIEW * s;
  const badgeSize = 43 * s;

  return (
    <Animated.View
      onLayout={() => SplashScreen.hide()}
      pointerEvents="none"
      accessibilityLabel="Restart Matrimony is loading"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, overflow: 'hidden' }, containerStyle]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, ringsStyle]}>
        <OrbitRing
          cx={58.5 * s}
          cy={91.5 * s}
          radius={ringRadius}
          ringSize={ringSize}
          ring={<PurpleRing size={ringSize} />}
          badgeAngle={28}
          badgeSize={badgeSize}
          haloColor="#CCAEFF"
          badge={<SendBadge size={badgeSize} />}
          direction={1}
          rotation={rotation}
          appear={ringAppear}
          badgeIn={badgeIn}
          pulse={pulse}
        />
        <OrbitRing
          cx={399 * s}
          cy={height - (DESIGN_HEIGHT - 861) * s}
          radius={ringRadius}
          ringSize={ringSize}
          ring={<CoralRing size={ringSize} />}
          badgeAngle={217.5}
          badgeSize={badgeSize}
          haloColor="#FFC7C7"
          badge={<HeartBadge size={badgeSize} />}
          direction={1}
          rotation={rotation}
          appear={ringAppear}
          badgeIn={badgeIn}
          pulse={pulse}
        />
      </Animated.View>

      <View style={styles.center}>
        <Animated.View style={logoStyle}>
          <Logo size={markWidth} />
        </Animated.View>
        <View style={{ width: wordWidth, height: (wordWidth * 16) / 143, marginTop: 12 * s, alignItems: 'center' }}>
          <Animated.View style={[styles.wordClip, wordClipStyle]}>
            <Wordmark width={wordWidth} />
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: '4%',
  },
  wordClip: {
    height: '100%',
    overflow: 'hidden',
    alignItems: 'center',
  },
});
