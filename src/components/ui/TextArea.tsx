import { useEffect, useId, type Ref } from "react";
import {
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useThemeColors } from "@/hooks/useThemeColors";

import { useFieldColors } from "./fieldColors";
import { FieldLabel, FieldMessage } from "./FieldMessage";

export type TextAreaProps = Omit<TextInputProps, "multiline" | "editable"> & {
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
  containerClassName = "",
  onFocus,
  onBlur,
  accessibilityLabel,
  style,
  ...inputProps
}: TextAreaProps) {
  const colors = useThemeColors();
  const field = useFieldColors();
  const labelId = useId();

  const minHeight = minRows * LINE_HEIGHT + PADDING_Y * 2;
  const maxHeight = maxRows * LINE_HEIGHT + PADDING_Y * 2;

  const focus = useSharedValue(0);
  const errorProgress = useSharedValue(error ? 1 : 0);

  useEffect(() => {
    errorProgress.set(withTiming(error ? 1 : 0, { duration: 180 }));
  }, [error, errorProgress]);

  const frameStyle = useAnimatedStyle(() => {
    const base = interpolateColor(
      focus.get(),
      [0, 1],
      [field.idle, field.focus],
    );
    return {
      borderColor: interpolateColor(
        errorProgress.get(),
        [0, 1],
        [base, field.error],
      ),
      shadowOpacity: focus.get() * 0.18,
    };
  });

  const count = typeof value === "string" ? value.length : 0;

  return (
    <View className={containerClassName}>
      <FieldLabel label={label} required={required} nativeID={labelId} />
      <Animated.View
        style={[
          {
            borderWidth: 1.5,
            borderRadius: 12,
            backgroundColor: disabled
              ? field.disabledBackground
              : field.background,
            shadowColor: field.focus,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 10,
          },
          frameStyle,
        ]}
      >
        <TextInput
          // Props from the caller first, so they can never override the
          // sizing / behaviour below.
          {...inputProps}
          ref={ref}
          multiline
          value={value}
          maxLength={maxLength}
          editable={!disabled}
          textAlignVertical="top"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityLabelledBy={label ? labelId : undefined}
          onFocus={(e) => {
            focus.set(withTiming(1, { duration: 160 }));
            onFocus?.(e);
          }}
          onBlur={(e) => {
            focus.set(withTiming(0, { duration: 160 }));
            onBlur?.(e);
          }}
          // NO fixed `height`. The native text view measures its own content,
          // so short text, long text, prefilled text and deleted text are all
          // sized correctly. We only clamp it between min and max.
          style={[
            {
              minHeight,
              maxHeight,
              paddingVertical: PADDING_Y,
              paddingHorizontal: 16,
              lineHeight: LINE_HEIGHT,
            },
            style,
          ]}
          className="font-poppins text-[14px] outline-none text-ink dark:text-night-text"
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
