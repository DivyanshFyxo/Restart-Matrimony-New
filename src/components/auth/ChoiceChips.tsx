import { Pressable, Text, View } from 'react-native';

import { selectionHaptic } from '@/utils/haptic';

type Option<T extends string> = { value: T; label: string };

type ChoiceChipsProps<T extends string> = {
  options: readonly Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  accessibilityLabel: string;
};

const COLUMNS = 3;

/** One-choice pills in even columns. The first option is the usual one and takes a full row. */
export function ChoiceChips<T extends string>({ options, value, onChange, accessibilityLabel }: ChoiceChipsProps<T>) {
  const [first, ...rest] = options;
  const rows: Option<T>[][] = [];
  for (let i = 0; i < rest.length; i += COLUMNS) rows.push(rest.slice(i, i + COLUMNS));

  const chip = (option: Option<T>) => {
    const selected = option.value === value;
    return (
      <Pressable
        key={option.value}
        onPress={() => {
          selectionHaptic();
          onChange(option.value);
        }}
        accessibilityRole="radio"
        accessibilityLabel={option.label}
        accessibilityState={{ checked: selected }}
        className={`min-h-[48px] flex-1 items-center justify-center rounded-full border-[1.5px] px-2 active:opacity-80 ${
          selected
            ? 'border-accent bg-accent'
            : 'border-[#E4DAF5] bg-white dark:border-night-border dark:bg-night-surface'
        }`}
      >
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          className={`font-poppins-medium text-[14px] ${selected ? 'text-white' : 'text-ink dark:text-night-text'}`}
        >
          {option.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={{ gap: 10 }}>
      {first ? <View className="flex-row">{chip(first)}</View> : null}
      {rows.map((row) => (
        <View key={row[0]?.value} className="flex-row" style={{ gap: 10 }}>
          {row.map(chip)}
        </View>
      ))}
    </View>
  );
}
