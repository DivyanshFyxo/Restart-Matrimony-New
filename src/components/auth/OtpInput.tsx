import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, type TextInputInstance } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { useAppTheme } from '@/theme/useAppTheme';

type OtpInputProps = {
  value: string;
  onChange: (code: string) => void;
  length: number;
  invalid?: boolean;
  /** The code was accepted: every box turns green. */
  success?: boolean;
  /** Bump to play the shake animation (e.g. after a wrong code). */
  shakeKey?: number;
  disabled?: boolean;
  autoFocus?: boolean;
};

const GAP = 10;
const MAX_BOX = 58;

type BoxState = 'idle' | 'active' | 'filled' | 'invalid' | 'success';

function Caret({ height, color }: { height: number; color: string }) {
  const blink = useSharedValue(1);
  useEffect(() => {
    blink.set(withRepeat(withSequence(withTiming(0, { duration: 450 }), withTiming(1, { duration: 450 })), -1));
    return () => cancelAnimation(blink);
  }, [blink]);
  const style = useAnimatedStyle(() => ({ opacity: blink.get() }));
  return <Animated.View style={[{ width: 2, height, borderRadius: 1, backgroundColor: color }, style]} />;
}

function CodeBox({ char, state, size }: { char: string; state: BoxState; size: number }) {
  const { colors, isDark } = useAppTheme();
  const lift = useSharedValue(0);
  const tone = useSharedValue(0);

  const border = {
    idle: isDark ? colors.border : '#E4DAF5',
    active: colors.accent,
    filled: isDark ? '#6B4FA8' : '#C9B2F5',
    invalid: colors.danger,
    success: colors.success,
  };
  const palette = [border.idle, border.active, border.filled, border.invalid, border.success];
  const target = { idle: 0, active: 1, filled: 2, invalid: 3, success: 4 }[state];

  useEffect(() => {
    tone.set(withTiming(target, { duration: 160 }));
    lift.set(withSpring(target === 1 ? 1 : 0, { damping: 15, stiffness: 260 }));
  }, [target, tone, lift]);

  const style = useAnimatedStyle(() => ({
    borderColor: interpolateColor(tone.get(), [0, 1, 2, 3, 4], palette),
    transform: [{ scale: 1 + lift.get() * 0.05 }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size * 1.16,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderRadius: 14,
          backgroundColor: state === 'filled' ? colors.accentSoft : colors.card,
        },
        style,
      ]}
    >
      {char ? (
        <Animated.View key={char} entering={ZoomIn.duration(150)}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={{
              fontFamily: 'Poppins_600SemiBold',
              fontSize: 24,
              color: state === 'invalid' ? colors.danger : state === 'success' ? colors.success : colors.text,
            }}
          >
            {char}
          </Text>
        </Animated.View>
      ) : state === 'active' ? (
        <Caret height={size * 0.44} color={colors.accent} />
      ) : null}
    </Animated.View>
  );
}

/**
 * One hidden TextInput drives the boxes, so paste, SMS autofill (iOS oneTimeCode / Android sms-otp)
 * and backspace all work natively.
 */
export function OtpInput({
  value,
  onChange,
  length,
  invalid = false,
  success = false,
  shakeKey = 0,
  disabled,
  autoFocus = true,
}: OtpInputProps) {
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const [rowWidth, setRowWidth] = useState(0);
  const shake = useSharedValue(0);

  useEffect(() => {
    if (shakeKey === 0 || reduceMotion) return;
    shake.set(
      withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  }, [shakeKey, shake, reduceMotion]);

  // Checking the code closes the keyboard. Open it again to retry a wrong one.
  useEffect(() => {
    if (shakeKey > 0 && !disabled) inputRef.current?.focus();
  }, [shakeKey, disabled]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  const box = rowWidth > 0 ? Math.min(MAX_BOX, (rowWidth - GAP * (length - 1)) / length) : 0;

  const stateOf = (index: number): BoxState => {
    if (success) return 'success';
    if (invalid) return 'invalid';
    if (index < value.length) return 'filled';
    return focused && index === value.length ? 'active' : 'idle';
  };

  return (
    <Pressable
      accessible={false}
      onPress={() => inputRef.current?.focus()}
      onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[{ flexDirection: 'row', justifyContent: 'center', gap: GAP, minHeight: MAX_BOX }, rowStyle]}
      >
        {box > 0
          ? Array.from({ length }, (_, index) => (
              <CodeBox key={index} char={value[index] ?? ''} state={stateOf(index)} size={box} />
            ))
          : null}
      </Animated.View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        caretHidden
        accessibilityLabel={`Verification code, ${value.length} of ${length} digits entered`}
        // Invisible but still focusable / pasteable.
        style={{ position: 'absolute', inset: 0, opacity: 0.01, color: 'transparent' }}
      />
    </Pressable>
  );
}
