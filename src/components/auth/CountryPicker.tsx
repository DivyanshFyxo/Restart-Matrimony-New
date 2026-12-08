import { Ionicons } from '@expo/vector-icons';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COUNTRIES, COUNTRY_ISOS, type CountryIso } from '@/constants/countries';
import { useThemeColors } from '@/hooks/useThemeColors';

type CountryPickerProps = {
  visible: boolean;
  selected: CountryIso;
  onSelect: (iso: CountryIso) => void;
  onClose: () => void;
};

export function CountryPicker({ visible, selected, onSelect, onClose }: CountryPickerProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} accessibilityLabel="Close country list" />
      <View
        className="rounded-t-3xl bg-white px-5 pt-3 dark:bg-night-surface"
        style={{ paddingBottom: insets.bottom + 12, maxHeight: '70%' }}
      >
        <View className="mb-3 h-1 w-10 self-center rounded-full bg-border dark:bg-night-border" />
        <Text className="mb-2 font-poppins-semibold text-[17px] text-ink dark:text-night-text">Select country</Text>
        <FlatList
          data={COUNTRY_ISOS}
          keyExtractor={(iso) => iso}
          renderItem={({ item }) => {
            const country = COUNTRIES[item];
            const isSelected = item === selected;
            return (
              <Pressable
                onPress={() => onSelect(item)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                className="flex-row items-center gap-3 rounded-xl px-2 py-3 active:bg-accent-soft dark:active:bg-night-elevated"
              >
                <Text className="text-[22px]">{country.flag}</Text>
                <Text className="flex-1 font-poppins text-[15px] text-ink dark:text-night-text">{country.name}</Text>
                <Text className="font-poppins text-[14px] text-ink-muted dark:text-night-muted">{country.dialCode}</Text>
                {isSelected ? <Ionicons name="checkmark-circle" size={20} color={colors.accent} /> : null}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}
