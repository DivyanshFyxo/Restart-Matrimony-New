import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, useColorScheme, View, type TextInputInstance } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { palette } from '@/theme/colors';

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  length: number;
  invalid?: boolean;
  /** Bump to play the shake animation (e.g. after a wrong code). */
  shakeKey?: number;
  disabled?: boolean;
  autoFocus?: boolean;
};

const GAP = 10;
const MAX_BOX = 56;

/**
 * One hidden TextInput drives the boxes, so paste, SMS autofill (iOS oneTimeCode / Android sms-otp)
 * and backspace all work natively.
 */
export function OtpInput({ value, onChange, length, invalid = false, shakeKey = 0, disabled, autoFocus = true }: OtpInputProps) {
  const isDark = useColorScheme() === 'dark';
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const [rowWidth, setRowWidth] = useState(0);

  const shake = useSharedValue(0);
  const caret = useSharedValue(1);

  useEffect(() => {
    if (shakeKey === 0) return;
    shake.set(
      withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  }, [shakeKey, shake]);

  useEffect(() => {
    caret.set(withRepeat(withSequence(withTiming(0, { duration: 450 }), withTiming(1, { duration: 450 })), -1));
  }, [caret]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  const caretStyle = useAnimatedStyle(() => ({ opacity: caret.get() }));

  const box = rowWidth > 0 ? Math.min(MAX_BOX, (rowWidth - GAP * (length - 1)) / length) : MAX_BOX;
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
      accessibilityLabel={`Verification code, ${value.length} of ${length} digits entered`}
    >
      <Animated.View style={[{ flexDirection: 'row', gap: GAP }, rowStyle]}>
        {Array.from({ length }, (_, i) => {
          const char = value[i] ?? '';
          const isActive = focused && i === activeIndex && value.length < length;
          const borderColor = invalid
            ? '#E5484D'
            : isActive
              ? palette.accent
              : char
                ? (isDark ? '#3B2A44' : '#E2D6F8')
                : (isDark ? '#3B2A44' : '#EEE8F7');
          return (
            <View
              key={i}
              style={[
                { width: box, height: box * 1.05, borderColor },
                isActive && {
                  shadowColor: palette.accent,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 6,
                  elevation: 3,
                },
              ]}
              className="items-center justify-center rounded-xl border-[1.5px] bg-white dark:bg-night-surface"
            >
              {char ? (
                <Animated.View key={`${i}-${char}`} entering={ZoomIn.duration(160)}>
                  <Text className="font-poppins-semibold text-[22px] text-ink dark:text-night-text">{char}</Text>
                </Animated.View>
              ) : isActive ? (
                <Animated.View style={[{ width: 2, height: box * 0.42, backgroundColor: palette.accent, borderRadius: 1 }, caretStyle]} />
              ) : null}
            </View>
          );
        })}
      </Animated.View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        autoFocus={autoFocus}
        maxLength={length}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        caretHidden
        accessibilityLabel="Verification code"
        // Invisible but still focusable / pasteable.
        style={{ position: 'absolute', inset: 0, opacity: 0.01, color: 'transparent' }}
      />
    </Pressable>
  );
}
