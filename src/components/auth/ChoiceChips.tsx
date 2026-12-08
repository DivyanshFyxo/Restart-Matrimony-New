import * as Haptics from 'expo-haptics';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

type ChoiceChipsProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  /** Stagger the chips in once (used after the matchmaker "types" its question). */
  animateIn?: boolean;
  accessibilityLabel: string;
};

export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  animateIn = false,
  accessibilityLabel,
}: ChoiceChipsProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} className="flex-row flex-wrap gap-2">
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <Animated.View key={option.value} entering={animateIn ? FadeIn.delay(i * 60).duration(260) : undefined}>
            <Pressable
              onPress={() => {
                if (Platform.OS !== 'web') void Haptics.selectionAsync();
                onChange(option.value);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              className={`rounded-full px-3.5 py-1.5 active:opacity-80 ${
                selected ? 'bg-accent' : 'bg-[#F1ECFA] dark:bg-night-elevated'
              }`}
            >
              <Text
                className={`font-poppins-medium text-[12px] ${selected ? 'text-white' : 'text-ink dark:text-night-text'}`}
              >
                {option.label}
              </Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
