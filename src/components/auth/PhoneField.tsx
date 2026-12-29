import { Ionicons } from '@expo/vector-icons';
import { useEffect, type Ref } from 'react';
import {
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';

import { COUNTRIES, DEFAULT_COUNTRY, normalizeNationalNumber } from '@/constants/countries';
import { useThemeColors } from '@/hooks/useThemeColors';

import { FieldMessage } from '@/components/ui/FieldMessage';
import { useFieldColors } from '@/components/ui/fieldColors';
import IndiaFlag from '@assets/icons/india.svg';

const HEIGHT = 56;
/** Only Indian numbers for now, so there is no country to choose. */
const COUNTRY = COUNTRIES[DEFAULT_COUNTRY];

type PhoneFieldProps = {
  value: string;
  onChangeText: (digits: string) => void;
  onBlur?: () => void;
  error?: string;
  label?: string;
  helperText?: string;
  inputRef?: Ref<TextInputInstance>;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
};

/** Mobile number in a pill as tall and round as AuthButton, with a fixed Indian flag. */
export function PhoneField({
  value,
  onChangeText,
  onBlur,
  label,
  helperText,
  error,
  inputRef,
  returnKeyType = 'done',
  onSubmitEditing,
}: PhoneFieldProps) {
  const colors = useThemeColors();
  const field = useFieldColors();
  const isInvalid = Boolean(error);
  const isComplete = COUNTRY.pattern.test(value);

  const focus = useSharedValue(0);
  const errorProgress = useSharedValue(isInvalid ? 1 : 0);

  useEffect(() => {
    errorProgress.set(withTiming(isInvalid ? 1 : 0, { duration: 180 }));
  }, [isInvalid, errorProgress]);

  const frameStyle = useAnimatedStyle(() => {
    const base = interpolateColor(focus.get(), [0, 1], [field.idle, field.focus]);
    return {
      borderColor: interpolateColor(errorProgress.get(), [0, 1], [base, field.error]),
      shadowOpacity: focus.get() * 0.16,
    };
  });

  return (
    <View>

      {label &&
        <Text className="mb-1.5 font-poppins-medium text-[13px] text-ink dark:text-night-text">
          {label}
        </Text>
      }

      <Animated.View
        style={[
          {
            height: HEIGHT,
            borderWidth: 1.5,
            borderRadius: HEIGHT / 2,
            paddingLeft: 14,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: field.background,
            shadowColor: field.focus,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 10,
          },
          frameStyle,
        ]}
      >
        <View accessible accessibilityRole="image" accessibilityLabel="India">
          <IndiaFlag width={28} height={28} />
        </View>

        <View className="flex-1 px-3">
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={(text) => onChangeText(normalizeNationalNumber(COUNTRY.iso, text))}
            onBlur={() => {
              focus.set(withTiming(0, { duration: 160 }));
              onBlur?.();
            }}
            onFocus={() => {
              focus.set(withTiming(1, { duration: 160 }));
            }}
            placeholder="10-digit mobile number"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel-national"
            returnKeyType={returnKeyType}
            onSubmitEditing={onSubmitEditing}
            accessibilityLabel="Phone number"
            className="h-[56px] font-poppins text-[15px] text-ink dark:text-night-text"
            style={{ paddingVertical: 0 }}
          />
        </View>
        {isComplete ? (
          <Animated.View entering={ZoomIn.duration(180)} style={{ paddingRight: 18 }}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          </Animated.View>
        ) : null}
      </Animated.View>

      <FieldMessage error={error} helperText={helperText} />
    </View>
  );
}
