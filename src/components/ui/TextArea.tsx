import { useEffect, useId, useState, type Ref } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useThemeColors } from '@/hooks/useThemeColors';

import { useFieldColors } from './fieldColors';
import { FieldLabel, FieldMessage } from './FieldMessage';

export type TextAreaProps = Omit<TextInputProps, 'multiline' | 'editable'> & {
  ref?: Ref<TextInputInstance>;
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  /** Grows with the text between these many lines. */
  minRows?: number;
  maxRows?: number;
  /** Shows "120/500" under the field when maxLength is set. */
  showCount?: boolean;
  containerClassName?: string;
};

const LINE_HEIGHT = 21;
const PADDING_Y = 12;

export function TextArea({
  ref,
  label,
  required,
  helperText,
  error,
  disabled = false,
  minRows = 3,
  maxRows = 8,
  showCount = true,
  maxLength,
  value,
  containerClassName = '',
  onFocus,
  onBlur,
  onContentSizeChange,
  accessibilityLabel,
  ...inputProps
}: TextAreaProps) {
  const colors = useThemeColors();
  const field = useFieldColors();
  const labelId = useId();

  const minHeight = minRows * LINE_HEIGHT + PADDING_Y * 2;
  const maxHeight = maxRows * LINE_HEIGHT + PADDING_Y * 2;
  const [height, setHeight] = useState(minHeight);

  const focus = useSharedValue(0);
  const errorProgress = useSharedValue(error ? 1 : 0);

  useEffect(() => {
    errorProgress.set(withTiming(error ? 1 : 0, { duration: 180 }));
  }, [error, errorProgress]);

  const frameStyle = useAnimatedStyle(() => {
    const base = interpolateColor(focus.get(), [0, 1], [field.idle, field.focus]);
    return {
      borderColor: interpolateColor(errorProgress.get(), [0, 1], [base, field.error]),
      shadowOpacity: focus.get() * 0.18,
    };
  });

  const count = typeof value === 'string' ? value.length : 0;

  return (
    <View className={containerClassName}>
      <FieldLabel label={label} required={required} nativeID={labelId} />
      <Animated.View
        style={[
          {
            borderWidth: 1.5,
            borderRadius: 12,
            backgroundColor: disabled ? field.disabledBackground : field.background,
            shadowColor: field.focus,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 10,
          },
          frameStyle,
        ]}
      >
        <TextInput
          ref={ref}
          multiline
          value={value}
          maxLength={maxLength}
          editable={!disabled}
          textAlignVertical="top"
          scrollEnabled={height >= maxHeight}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityLabelledBy={label ? labelId : undefined}
          onContentSizeChange={(e) => {
            const next = e.nativeEvent.contentSize.height + PADDING_Y * 2;
            setHeight(Math.min(maxHeight, Math.max(minHeight, next)));
            onContentSizeChange?.(e);
          }}
          onFocus={(e) => {
            focus.set(withTiming(1, { duration: 160 }));
            onFocus?.(e);
          }}
          onBlur={(e) => {
            focus.set(withTiming(0, { duration: 160 }));
            onBlur?.(e);
          }}
          style={{ height, paddingVertical: PADDING_Y, paddingHorizontal: 16, lineHeight: LINE_HEIGHT }}
          className="font-poppins text-[14px] outline-none text-ink dark:text-night-text"
          {...inputProps}
        />
      </Animated.View>
      <FieldMessage
        error={error}
        helperText={helperText}
        right={showCount && maxLength ? `${count}/${maxLength}` : undefined}
      />
    </View>
  );
}
