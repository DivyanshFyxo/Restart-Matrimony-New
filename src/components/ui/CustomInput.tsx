import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from './AppText';
import { useFieldColors } from './fieldColors';
import { useAppTheme } from '@/theme/useAppTheme';

export type CustomInputProps = Omit<TextInputProps, 'editable'> & {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  /** Ionicons name for the leading icon. */
  icon?: string;
  disabled?: boolean;
  /** Optional trailing element (e.g. a clear button). */
  right?: ReactNode;
};

/**
 * Styled text input for edit-profile steps.
 * Uses the same field color system as Input and TextArea.
 */
export function CustomInput({
  label,
  required,
  helperText,
  error,
  icon,
  disabled = false,
  right,
  onFocus,
  onBlur,
  ...inputProps
}: CustomInputProps) {
  const { colors, ms, spacing, radii, fs } = useAppTheme();
  const field = useFieldColors();
  const isInvalid = Boolean(error);

  const focus = useSharedValue(0);
  const errorProg = useSharedValue(isInvalid ? 1 : 0);

  useEffect(() => {
    errorProg.set(withTiming(isInvalid ? 1 : 0, { duration: 180 }));
  }, [isInvalid, errorProg]);

  const borderStyle = useAnimatedStyle(() => {
    const base = interpolateColor(focus.get(), [0, 1], [field.idle, field.focus]);
    return {
      borderColor: interpolateColor(errorProg.get(), [0, 1], [base, field.error]),
      shadowOpacity: focus.get() * 0.18,
    };
  });

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <View style={{ flexDirection: 'row' }}>
          <AppText variant="bodyMedium" maxFontSizeMultiplier={1.2}>{label}</AppText>
          {required ? (
            <AppText variant="bodyMedium" color="primary" maxFontSizeMultiplier={1.2}> *</AppText>
          ) : null}
        </View>
      ) : null}

      <Animated.View
        style={[
          {
            height: ms(50),
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1.5,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
            backgroundColor: disabled ? field.disabledBackground : field.background,
            shadowColor: field.focus,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 10,
          },
          borderStyle,
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon as never}
            size={ms(18)}
            color={isInvalid ? field.error : colors.textMuted}
          />
        ) : null}

        <TextInput
          editable={!disabled}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(e) => {
            focus.set(withTiming(1, { duration: 160 }));
            onFocus?.(e);
          }}
          onBlur={(e) => {
            focus.set(withTiming(0, { duration: 160 }));
            onBlur?.(e);
          }}
          style={{
            flex: 1,
            height: '100%',
            fontFamily: 'Poppins_400Regular',
            fontSize: fs(14),
            color: disabled ? colors.textMuted : colors.text,
          }}
          maxFontSizeMultiplier={1.2}
          {...inputProps}
        />

        {right ?? null}
      </Animated.View>

      {error ? (
        <AppText variant="caption" color="danger" style={{ marginTop: 1 }}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color="textMuted" style={{ marginTop: 1 }}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}
