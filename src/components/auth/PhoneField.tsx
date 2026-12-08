import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState, type Ref } from 'react';
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { COUNTRIES, DEFAULT_COUNTRY, normalizeNationalNumber, type CountryIso } from '@/constants/countries';
import { useThemeColors } from '@/hooks/useThemeColors';

import { useFieldColors } from '@/components/ui/fieldColors';
import { CountryPicker } from './CountryPicker';

type PhoneFieldProps = {
  countryIso?: CountryIso;
  onCountryChange?: (iso: CountryIso) => void;
  value: string;
  onChangeText: (digits: string) => void;
  onBlur?: () => void;
  error?: string;
  label?: string;
  inputRef?: Ref<TextInputInstance>;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
};

export function PhoneField({
  countryIso,
  onCountryChange,
  value,
  onChangeText,
  onBlur,
  label,
  error,
  inputRef,
  returnKeyType = 'done',
  onSubmitEditing,
}: PhoneFieldProps) {
  const colors = useThemeColors();
  const field = useFieldColors();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const country = COUNTRIES[countryIso ?? DEFAULT_COUNTRY];
  const isInvalid = Boolean(error);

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
            minHeight: 56,
            borderWidth: 1.5,
            borderRadius: 14,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: field.background,
            shadowColor: field.focus,
            shadowOffset: { width: 0, height: 4 },
            shadowRadius: 10,
            overflow: 'hidden',
          },
          frameStyle,
        ]}
      >
        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Country ${country.name}, ${country.dialCode}. Change country`}
          className="h-[56px] flex-row items-center gap-2 px-2 active:opacity-70"
          style={{ borderRightWidth: 1, borderRightColor: focused ? colors.primarySoft : colors.cardBorder }}
        >
          <Text className="text-[16px]">{country.flag}</Text>
          <Text className="font-poppins-medium text-[14px] text-ink dark:text-night-text">
            {country.dialCode}
          </Text>
          <Ionicons name="chevron-down" size={12} color={colors.textMuted} />
        </Pressable>

        <View className="flex-1 px-3">
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={(text) => onChangeText(normalizeNationalNumber(countryIso ?? DEFAULT_COUNTRY, text))}
            maxLength={value.length === 0 ? undefined : country.maxLength}
            onBlur={() => {
              setFocused(false);
              focus.set(withTiming(0, { duration: 160 }));
              onBlur?.();
            }}
            onFocus={() => {
              setFocused(true);
              focus.set(withTiming(1, { duration: 160 }));
            }}
            placeholder="Enter phone number"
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
      </Animated.View>

      {/* <FieldMessage
        error={error}
        helperText={!error ? `We'll send a one-time code to ${country.dialCode} ${value || 'your number'}.` : undefined}
      /> */}

      <CountryPicker
        visible={pickerOpen}
        selected={countryIso ?? DEFAULT_COUNTRY}
        onClose={() => setPickerOpen(false)}
        onSelect={(iso) => {
          if (Platform.OS !== 'web') void Haptics.selectionAsync();
          onCountryChange?.(iso);
          onChangeText(normalizeNationalNumber(iso, value));
          setPickerOpen(false);
        }}
      />
    </View>
  );
}
