import { Ionicons } from '@expo/vector-icons';
import { useEffect, useId, useState, type ReactNode, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useThemeColors } from '@/hooks/useThemeColors';

import { useFieldColors } from './fieldColors';
import { FieldLabel, FieldMessage } from './FieldMessage';

type Size = 'md' | 'lg';

export type InputProps = Omit<TextInputProps, 'editable' | 'secureTextEntry'> & {
  ref?: Ref<TextInputInstance>;
  label?: string;
  required?: boolean;
  helperText?: string;
  /** Shows the message and turns the border red. */
  error?: string;
  /** Red border without a message (e.g. when the message is rendered elsewhere). */
  invalid?: boolean;
  disabled?: boolean;
  /** Password field with a show/hide eye toggle. */
  secure?: boolean;
  left?: ReactNode;
  right?: ReactNode;
  size?: Size;
  /** Fully rounded, like the large buttons of the login and signup screens. */
  pill?: boolean;
  containerClassName?: string;
};

const HEIGHT: Record<Size, number> = { md: 48, lg: 56 };

export function Input({
  ref,
  label,
  required,
  helperText,
  error,
  invalid = false,
  disabled = false,
  secure = false,
  left,
  right,
  size = 'lg',
  pill = false,
  containerClassName = '',
  onFocus,
  onBlur,
  accessibilityLabel,
  ...inputProps
}: InputProps) {
  const colors = useThemeColors();
  const field = useFieldColors();
  const labelId = useId();
  const [hidden, setHidden] = useState(secure);

  const isInvalid = invalid || Boolean(error);
  const focus = useSharedValue(0);
  const errorProgress = useSharedValue(isInvalid ? 1 : 0);

  useEffect(() => {
    errorProgress.set(withTiming(isInvalid ? 1 : 0, { duration: 180 }));
  }, [isInvalid, errorProgress]);

  const frameStyle = useAnimatedStyle(() => {
    const base = interpolateColor(focus.get(), [0, 1], [field.idle, field.focus]);
    return {
      borderColor: interpolateColor(errorProgress.get(), [0, 1], [base, field.error]),
      shadowOpacity: focus.get() * 0.18,
    };
  });

  return (
    <View className={containerClassName}>
      <FieldLabel label={label} required={required} nativeID={labelId} />
      <Animated.View
        style={[
          {
            height: HEIGHT[size],
            borderWidth: 1.5,
            borderRadius: pill ? HEIGHT[size] / 2 : 12,
            paddingHorizontal: pill ? 22 : 16,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: disabled ? field.disabledBackground : field.background,
            shadowColor: field.focus,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 10,
          },
          frameStyle,
        ]}
      >
        {left}
        <TextInput
          ref={ref}
          editable={!disabled}
          secureTextEntry={hidden}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityLabelledBy={label ? labelId : undefined}
          accessibilityState={{ disabled }}
          onFocus={(e) => {
            focus.set(withTiming(1, { duration: 160 }));
            onFocus?.(e);
          }}
          onBlur={(e) => {
            focus.set(withTiming(0, { duration: 160 }));
            onBlur?.(e);
          }}
          className={`h-full flex-1 font-poppins outline-none ${pill ? 'text-[15px]' : 'text-[14px]'} ${disabled ? 'text-ink-muted dark:text-night-muted' : 'text-ink dark:text-night-text'}`}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            className="ml-2 active:opacity-60"
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : (
          right
        )}
      </Animated.View>
      <FieldMessage error={error} helperText={helperText} />
    </View>
  );
}
