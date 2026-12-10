import Ionicons from "@expo/vector-icons/Ionicons";
import { useMemo, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useFieldColors } from "@/components/ui/fieldColors";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type InterestsInputProps = {
  label?: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  helperText?: string;
  maxCount?: number;
  /** Tap-to-add ideas shown below the input. Already added ones are hidden. */
  suggestions?: string[];
};

const DEFAULT_SUGGESTIONS = [
  "Travel",
  "Music",
  "Cooking",
  "Reading",
  "Fitness",
  "Movies",
  "Photography",
  "Yoga",
];

const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
const sameInterest = (a: string, b: string) =>
  normalize(a).toLocaleLowerCase() === normalize(b).toLocaleLowerCase();

/**
 * Chip based interest picker. Type an interest and press + (or the keyboard
 * done key, or a comma) to add it. Tap a chip's x to remove it.
 */
export function InterestsInput({
  label,
  value,
  onChange,
  placeholder = "Add an interest",
  helperText,
  maxCount,
  suggestions = DEFAULT_SUGGESTIONS,
}: InterestsInputProps) {
  const t = useAppTheme();
  const field = useFieldColors();
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);

  const styles = useThemedStyles((th) => ({
    inputRow: {
      minHeight: th.ms(54),
      flexDirection: "row",
      alignItems: "center",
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
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: th.colors.primary,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: th.spacing.sm,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xs,
      minHeight: th.ms(36),
      paddingLeft: th.spacing.md,
      paddingRight: th.spacing.sm,
      borderRadius: th.radii.pill,
      backgroundColor: th.colors.primarySoft,
      borderWidth: 1,
      borderColor: th.colors.primary + "33",
    },
    suggestionChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xxs,
      minHeight: th.ms(34),
      paddingHorizontal: th.spacing.md,
      borderRadius: th.radii.pill,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: th.colors.cardBorder,
      backgroundColor: th.colors.card,
    },
  }));

  const atMax = Boolean(maxCount && value.length >= maxCount);
  const trimmed = normalize(draft);
  const isDuplicate = value.some((item) => sameInterest(item, trimmed));
  const canAdd = trimmed.length > 0 && !isDuplicate && !atMax;

  const visibleSuggestions = useMemo(
    () =>
      suggestions
        .filter((s) => !value.some((item) => sameInterest(item, s)))
        .slice(0, 6),
    [suggestions, value],
  );

  const addItems = (rawItems: string[]) => {
    const additions: string[] = [];
    for (const raw of rawItems) {
      const item = normalize(raw);
      if (!item) continue;
      const exists =
        value.some((existing) => sameInterest(existing, item)) ||
        additions.some((existing) => sameInterest(existing, item));
      if (!exists) additions.push(item);
    }
    if (additions.length === 0) return;

    const merged = [...value, ...additions];
    selectionHaptic();
    onChange(maxCount ? merged.slice(0, maxCount) : merged);
  };

  const handleAdd = () => {
    if (isDuplicate) {
      setDraft("");
      return;
    }
    if (!canAdd) return;
    addItems([trimmed]);
    setDraft("");
  };

  const handleTextChange = (text: string) => {
    // A comma finishes the current token, the same as pressing +.
    if (text.includes(",")) {
      const parts = text.split(",");
      addItems(parts.slice(0, -1));
      setDraft(parts[parts.length - 1] ?? "");
      return;
    }
    setDraft(text);
  };

  const removeItem = (item: string) => {
    selectionHaptic();
    onChange(value.filter((existing) => existing !== item));
  };

  const statusText = atMax
    ? `You have added the maximum of ${maxCount} interests.`
    : isDuplicate
      ? "You have already added this interest."
      : helperText;

  return (
    <View style={{ gap: t.spacing.sm }}>
      {!!label || maxCount ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {!!label ? (
            <AppText
              variant="bodyMedium"
              maxFontSizeMultiplier={t.maxFontScale}
            >
              {label}
            </AppText>
          ) : (
            <View />
          )}
          {maxCount ? (
            <AppText
              variant="captionMedium"
              color={atMax ? "primary" : "textMuted"}
              maxFontSizeMultiplier={t.maxFontScale}
            >
              {value.length}/{maxCount}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.inputRow,
          {
            borderColor: focused ? field.focus : field.idle,
            opacity: atMax ? 0.6 : 1,
          },
        ]}
      >
        <Ionicons
          name="sparkles-outline"
          size={t.iconSizes.sm - 1}
          color={focused ? t.colors.primary : t.colors.textMuted}
        />
        <TextInput
          value={draft}
          onChangeText={handleTextChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleAdd}
          editable={!atMax}
          blurOnSubmit={false}
          placeholder={atMax ? "Limit reached" : placeholder}
          placeholderTextColor={t.colors.textMuted}
          selectionColor={t.colors.primary}
          autoCapitalize="sentences"
          autoCorrect={false}
          returnKeyType="done"
          maxLength={40}
          accessibilityLabel={label ? `Add ${label}` : "Add interest"}
          style={{
            flex: 1,
            height: "100%",
            fontFamily: "Poppins_400Regular",
            fontSize: t.fs(14),
            color: t.colors.text,
          }}
          maxFontSizeMultiplier={1.2}
        />

        {draft.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear text"
            hitSlop={8}
            onPress={() => setDraft("")}
          >
            <Ionicons
              name="close-circle"
              size={t.ms(18)}
              color={t.colors.textMuted}
            />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={trimmed ? `Add ${trimmed}` : "Add interest"}
          accessibilityState={{ disabled: !canAdd }}
          disabled={!canAdd}
          onPress={handleAdd}
          hitSlop={6}
          style={({ pressed }) => [
            styles.addButton,
            { opacity: canAdd ? (pressed ? 0.75 : 1) : 0.35 },
          ]}
        >
          <Ionicons name="add" size={t.ms(22)} color={t.colors.textInverse} />
        </Pressable>
      </View>

      {!!statusText ? (
        <AppText
          variant="caption"
          color={atMax ? "primary" : "textMuted"}
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={t.maxFontScale}
        >
          {statusText}
        </AppText>
      ) : null}

      {value.length > 0 ? (
        <View style={styles.chips}>
          {value.map((item) => (
            <View key={item} style={styles.chip}>
              <AppText
                variant="captionMedium"
                color="primary"
                maxFontSizeMultiplier={t.maxFontScale}
              >
                {item}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item}`}
                hitSlop={8}
                onPress={() => removeItem(item)}
              >
                <Ionicons
                  name="close-circle"
                  size={t.ms(18)}
                  color={t.colors.primary}
                />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {!atMax && visibleSuggestions.length > 0 ? (
        <View style={{ gap: t.spacing.xs, marginTop: t.spacing.xs }}>
          <AppText
            variant="caption"
            color="textMuted"
            maxFontSizeMultiplier={t.maxFontScale}
          >
            Suggestions
          </AppText>
          <View style={styles.chips}>
            {visibleSuggestions.map((item) => (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityLabel={`Add ${item}`}
                onPress={() => addItems([item])}
                style={({ pressed }) => [
                  styles.suggestionChip,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Ionicons
                  name="add"
                  size={t.ms(14)}
                  color={t.colors.textMuted}
                />
                <AppText
                  variant="captionMedium"
                  color="textMuted"
                  maxFontSizeMultiplier={t.maxFontScale}
                >
                  {item}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
