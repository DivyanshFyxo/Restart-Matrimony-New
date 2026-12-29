import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useRef, useState, type Ref } from 'react';
import { Modal, Platform, Pressable, Text, View, useColorScheme, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColors } from '@/hooks/useThemeColors';
import { formatDob, MAX_AGE, maskDob, MIN_AGE, parseDob, yearsAgo } from '@/utils/date';

import { AppIcon } from '@/components/ui/AppIcon';
import { Input } from '@/components/ui/Input';

type DateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  inputRef?: Ref<TextInputInstance>;
  onSubmitEditing?: () => void;
  label?: string;
  required?: boolean;
  /** Fully rounded, see Input. */
  pill?: boolean;
};

/** DD/MM/YYYY field: type it, or tap the calendar for the native picker (iOS/Android). */
export function DateField({ value, onChange, onBlur, error, inputRef, onSubmitEditing, label = 'Date of birth', required, pill }: DateFieldProps) {
  const colors = useThemeColors();
  const isDark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const [iosOpen, setIosOpen] = useState(false);
  // Opening the calendar takes the focus away, but the answer is still coming.
  const picking = useRef(false);
  const [draft, setDraft] = useState<Date>(() => yearsAgo(25));

  const maximumDate = yearsAgo(MIN_AGE);
  const minimumDate = yearsAgo(MAX_AGE);
  const initial = parseDob(value) ?? yearsAgo(25);

  const closeIos = () => {
    picking.current = false;
    setIosOpen(false);
  };

  const openPicker = () => {
    picking.current = true;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initial,
        mode: 'date',
        maximumDate,
        minimumDate,
        onValueChange: (_event, date) => {
          picking.current = false;
          onChange(formatDob(date));
          onBlur?.();
        },
        onDismiss: () => {
          picking.current = false;
        },
      });
      return;
    }
    setDraft(initial);
    setIosOpen(true);
  };

  return (
    <View>
      <Input
        label={label}
        required={required}
        pill={pill}
        ref={inputRef}
        error={error}
        value={value}
        onChangeText={(text) => onChange(maskDob(text))}
        onBlur={() => {
          if (!picking.current) onBlur?.();
        }}
        placeholder="DD/MM/YYYY"
        keyboardType="number-pad"
        returnKeyType="next"
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel="Date of birth, day month year"
        right={
          Platform.OS === 'web' ? null : (
            <Pressable
              onPress={openPicker}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Open calendar"
              className="ml-2 active:opacity-60"
            >
              <AppIcon name="calendar" size={24} color={colors.textMuted} />
            </Pressable>
          )
        }
      />

      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="slide" onRequestClose={closeIos}>
          <Pressable className="flex-1 bg-black/40" onPress={closeIos} accessibilityLabel="Close calendar" />
          <View className="rounded-t-3xl bg-white px-4 pt-3 dark:bg-night-surface" style={{ paddingBottom: insets.bottom + 8 }}>
            <View className="flex-row items-center justify-between px-1">
              <Pressable onPress={closeIos} hitSlop={10} accessibilityRole="button">
                <Text className="font-poppins text-[15px] text-ink-muted dark:text-night-muted">Cancel</Text>
              </Pressable>
              <Text className="font-poppins-semibold text-[15px] text-ink dark:text-night-text">Date of Birth</Text>
              <Pressable
                onPress={() => {
                  onChange(formatDob(draft));
                  onBlur?.();
                  closeIos();
                }}
                hitSlop={10}
                accessibilityRole="button"
              >
                <Text className="font-poppins-semibold text-[15px] text-primary">Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={draft}
              mode="date"
              display="spinner"
              maximumDate={maximumDate}
              minimumDate={minimumDate}
              themeVariant={isDark ? 'dark' : 'light'}
              onValueChange={(_event, date) => setDraft(date)}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
