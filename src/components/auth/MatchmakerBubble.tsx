import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Text, useColorScheme, View } from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { palette } from '@/theme/colors';

const TYPING_MS = 700;

function Dot({ progress, index }: { progress: SharedValue<number>; index: number }) {
  const style = useAnimatedStyle(() => {
    const phase = (progress.get() + index * 0.22) % 1;
    const lift = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    return { opacity: 0.35 + lift * 0.65, transform: [{ translateY: -lift * 3 }] };
  });
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: palette.accent }, style]} />;
}

function TypingDots() {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration: 900 }), -1));
  }, [progress]);
  return (
    <View accessibilityLabel="Matchmaker is typing" className="h-6 flex-row items-center gap-1.5">
      {[0, 1, 2].map((i) => (
        <Dot key={i} progress={progress} index={i} />
      ))}
    </View>
  );
}

type MatchmakerBubbleProps = {
  message: string;
  /** Rendered under the message (e.g. answer chips). */
  children?: ReactNode;
};

/** AI matchmaker card: shows a typing indicator, then the question and its answers. */
export function MatchmakerBubble({ message, children }: MatchmakerBubbleProps) {
  const reduceMotion = useReducedMotion();
  const background = useColorScheme() === 'dark' ? palette.deepPurple : palette.white;
  const [revealed, setRevealed] = useState(reduceMotion);
  const glow = useSharedValue(0);
  const text = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setTimeout(() => setRevealed(true), TYPING_MS);
    return () => clearTimeout(id);
  }, [reduceMotion]);

  useEffect(() => {
    if (revealed && !reduceMotion) {
      text.set(withTiming(1, { duration: 260 }));
      glow.set(withSequence(withTiming(1, { duration: 260 }), withDelay(300, withTiming(0, { duration: 700 }))));
    }
  }, [revealed, reduceMotion, glow, text]);

  const textStyle = useAnimatedStyle(() => ({ opacity: text.get() }));
  const cardStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(137, 68, 255, ${0.14 + glow.get() * 0.5})`,
  }));

  return (
    <Animated.View
      style={[{ borderWidth: 1.5, borderRadius: 16, padding: 16, backgroundColor: background }, cardStyle]}
    >
      {/* The text always takes its space, so the form below never jumps. */}
      <View>
        <Animated.View style={textStyle}>
          <Text className="font-poppins text-[14px] leading-[21px] text-ink dark:text-night-text">{message}</Text>
        </Animated.View>
        {revealed ? null : (
          <Animated.View exiting={FadeOut.duration(120)} style={{ position: 'absolute', left: 0, top: 0 }}>
            <TypingDots />
          </Animated.View>
        )}
      </View>
      <View className="mt-3">{children}</View>
    </Animated.View>
  );
}
