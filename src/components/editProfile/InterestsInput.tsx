import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useFieldColors } from '@/components/ui/fieldColors';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

type InterestsInputProps = {
  label?: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  helperText?: string;
  maxCount?: number;
};

/**
 * Chip/token interest picker: type an interest and tap the + button (or the
 * keyboard's done key) to add it as a removable chip. No comma-separated text.
 */
export function InterestsInput({
  label,
  value,
  onChange,
  placeholder = 'Add an interest...',
  helperText,
  maxCount,
}: InterestsInputProps) {
  const t = useAppTheme();
  const field = useFieldColors();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);

  const styles = useThemedStyles((th) => ({
    inputRow: {
      minHeight: th.ms(54),
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.sm,
      paddingLeft: th.spacing.md,
      paddingRight: th.spacing.sm,
      borderRadius: th.radii.md,
      borderWidth: 1.5,
      backgroundColor: field.background,
    },
    addButton: {
      width: th.ms(38),
      height: th.ms(38),
      borderRadius: th.ms(19),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: th.colors.primary,
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: th.spacing.sm,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.xs + 2,
      minHeight: th.ms(36),
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs + 2,
      borderRadius: th.radii.pill,
      backgroundColor: th.colors.primarySoft,
      borderWidth: 1,
      borderColor: th.colors.primary + '33',
    },
  }));

  const atMax = Boolean(maxCount && value.length >= maxCount);
  const trimmed = draft.trim();
  const isDuplicate = value.some(
    (item) => item.trim().toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
  );
  const canAdd = Boolean(trimmed) && !isDuplicate && !atMax;

  const addItems = (rawItems: string[]) => {
    const additions = rawItems
      .map((item) => item.trim().replace(/\s+/g, ' '))
      .filter(Boolean)
      .filter(
        (item) =>
          !value.some(
            (existing) => existing.trim().toLocaleLowerCase() === item.toLocaleLowerCase(),
          ),
      );
    if (additions.length === 0) return;
    const next = maxCount ? [...value, ...additions].slice(0, maxCount) : [...value, ...additions];
    selectionHaptic();
    onChange(next);
  };

  const handleAdd = () => {
    if (!canAdd) {
      if (isDuplicate) setDraft('');
      return;
    }
    addItems([trimmed]);
    setDraft('');
  };

  const handleTextChange = (text: string) => {
    // A comma finishes the current token, just like the + button.
    if (text.includes(',')) {
      const parts = text.split(',');
      addItems(parts.slice(0, -1));
      setDraft(parts[parts.length - 1] ?? '');
      return;
    }
    setDraft(text);
  };

  const removeItem = (item: string) => {
    selectionHaptic();
    onChange(value.filter((existing) => existing !== item));
  };

  return (
    <View style={{ gap: t.spacing.sm }}>
      {!!label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="bodyMedium" maxFontSizeMultiplier={t.maxFontScale}>
            {label}
          </AppText>
          {maxCount ? (
            <AppText variant="caption" color="textMuted" maxFontSizeMultiplier={t.maxFontScale}>
              {value.length}/{maxCount}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.inputRow,
          { borderColor: focused ? field.focus : field.idle },
        ]}
      >
        <Ionicons name="color-palette-outline" size={t.iconSizes.sm - 1} color={t.colors.textMuted} />
        <TextInput
          value={draft}
          onChangeText={handleTextChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleAdd}
          placeholder={placeholder}
          placeholderTextColor={t.colors.textMuted}
          selectionColor={t.colors.primary}
          autoCapitalize="sentences"
          returnKeyType="done"
          maxLength={40}
          accessibilityLabel={label ? `Add ${label}` : 'Add interest'}
          style={{
            flex: 1,
            height: '100%',
            fontFamily: 'Poppins_400Regular',
            fontSize: t.fs(14),
            color: t.colors.text,
          }}
          maxFontSizeMultiplier={1.2}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={trimmed ? `Add ${trimmed}` : 'Add interest'}
          accessibilityState={{ disabled: !canAdd }}
          disabled={!canAdd}
          onPress={handleAdd}
          hitSlop={6}
          style={({ pressed }) => [
            styles.addButton,
            { opacity: canAdd ? (pressed ? 0.75 : 1) : 0.4 },
          ]}
        >
          <Ionicons name="add" size={t.ms(22)} color={t.colors.textInverse} />
        </Pressable>
      </View>

      {value.length > 0 ? (
        <View style={styles.chips}>
          {value.map((item) => (
            <View key={item} style={styles.chip}>
              <AppText variant="captionMedium" color="primary" maxFontSizeMultiplier={t.maxFontScale}>
                {item}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item}`}
                hitSlop={8}
                onPress={() => removeItem(item)}
              >
                <Ionicons name="close-circle" size={t.ms(18)} color={t.colors.primary} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {!!helperText ? (
        <AppText variant="caption" color={atMax ? 'primary' : 'textMuted'} maxFontSizeMultiplier={t.maxFontScale}>
          {atMax ? 'Maximum interests added' : helperText}
        </AppText>
      ) : null}
    </View>
  );
}
