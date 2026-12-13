import Ionicons from "@expo/vector-icons/Ionicons";
import { useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputKeyPressEvent,
} from "react-native";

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

  // Animated ring for the add button when a valid token is present
  const addScale = useRef(new Animated.Value(1)).current;
  const addPulse = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInputInstance>(null);

  const styles = useThemedStyles((th) => ({
    /* ── Input row ─────────────────────────────────────────── */
    inputRow: {
      minHeight: th.ms(56),
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm,
      paddingLeft: th.spacing.md,
      paddingRight: th.spacing.xs,
      borderRadius: th.radii.md,
      borderWidth: 1.5,
      backgroundColor: field.background,
    },
    addButton: {
      width: th.ms(40),
      height: th.ms(40),
      borderRadius: th.ms(20),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: th.colors.primary,
    },

    /* ── Chips ─────────────────────────────────────────────── */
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
      paddingRight: th.spacing.xs,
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

    /* ── Empty / limit banner ──────────────────────────────── */
    limitBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm,
      paddingVertical: th.spacing.sm,
      paddingHorizontal: th.spacing.md,
      borderRadius: th.radii.md,
      backgroundColor: th.colors.primary + "10",
      borderWidth: 1,
      borderColor: th.colors.primary + "28",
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

    // Little confirmation pulse on the add button
    Animated.sequence([
      Animated.timing(addPulse, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(addPulse, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleAdd = () => {
    if (isDuplicate) {
      setDraft("");
      return;
    }
    if (!canAdd) return;
    addItems([trimmed]);
    setDraft("");
    inputRef.current?.focus();
  };

  const handleTextChange = (text: string) => {
    // A comma finishes the current token, same as pressing +.
    if (text.includes(",")) {
      const parts = text.split(",");
      addItems(parts.slice(0, -1));
      setDraft(parts[parts.length - 1] ?? "");
      return;
    }
    setDraft(text);
  };

  // Enter key on hardware keyboards / web
  const handleKeyPress = (e: TextInputKeyPressEvent) => {
    if (e.nativeEvent.key === "Enter") {
      e.preventDefault?.();
      handleAdd();
    }
  };

  const removeItem = (item: string) => {
    selectionHaptic();
    onChange(value.filter((existing) => existing !== item));
  };

  const statusText = isDuplicate
    ? "You've already added this interest."
    : helperText;

  const animateAddIn = () =>
    Animated.spring(addScale, {
      toValue: 0.92,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();
  const animateAddOut = () =>
    Animated.spring(addScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();

  return (
    <View style={{ gap: t.spacing.sm }}>
      {/* ── Label + counter ─────────────────────────────────── */}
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
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: t.spacing.sm,
                paddingVertical: 2,
                borderRadius: t.radii.pill,
                backgroundColor: atMax
                  ? t.colors.primary + "18"
                  : t.colors.cardBorder + "60",
              }}
            >
              <AppText
                variant="captionMedium"
                color={atMax ? "primary" : "textMuted"}
                maxFontSizeMultiplier={t.maxFontScale}
              >
                {value.length}/{maxCount}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* ── Input row ───────────────────────────────────────── */}
      <View
        style={[
          styles.inputRow,
          {
            borderColor: focused ? field.focus : field.idle,
            opacity: atMax ? 0.65 : 1,
          },
        ]}
      >
        <Ionicons
          name={focused ? "sparkles" : "sparkles-outline"}
          size={t.iconSizes.sm - 1}
          color={focused ? t.colors.primary : t.colors.textMuted}
        />

        <TextInput
          ref={inputRef}
          value={draft}
          onChangeText={handleTextChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={handleAdd}
          onKeyPress={handleKeyPress}
          editable={!atMax}
          blurOnSubmit={false}
          placeholder={atMax ? "Interest limit reached" : placeholder}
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

        {draft.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear text"
            hitSlop={8}
            onPress={() => {
              setDraft("");
              inputRef.current?.focus();
            }}
          >
            <Ionicons
              name="close-circle"
              size={t.ms(18)}
              color={t.colors.textMuted}
            />
          </Pressable>
        )}

        <Animated.View
          style={{
            transform: [
              {
                scale: Animated.multiply(
                  addScale,
                  addPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.08],
                  }),
                ),
              },
            ],
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={trimmed ? `Add ${trimmed}` : "Add interest"}
            accessibilityState={{ disabled: !canAdd }}
            disabled={!canAdd}
            onPress={handleAdd}
            onPressIn={canAdd ? animateAddIn : undefined}
            onPressOut={canAdd ? animateAddOut : undefined}
            hitSlop={6}
            style={[styles.addButton, { opacity: canAdd ? 1 : 0.35 }]}
          >
            <Ionicons name="add" size={t.ms(22)} color={t.colors.textInverse} />
          </Pressable>
        </Animated.View>
      </View>

      {/* ── Live status hint ────────────────────────────────── */}
      {!!statusText ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
          }}
        >
          {isDuplicate && (
            <Ionicons
              name="alert-circle-outline"
              size={t.ms(13)}
              color={t.colors.primary}
            />
          )}
          <AppText
            variant="caption"
            color={isDuplicate ? "primary" : "textMuted"}
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={t.maxFontScale}
          >
            {statusText}
          </AppText>
        </View>
      ) : null}

      {/* ── Limit-reached banner (replaces the input) ───────── */}
      {atMax && (
        <View style={styles.limitBanner}>
          <Ionicons
            name="checkmark-circle"
            size={t.ms(18)}
            color={t.colors.primary}
          />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="captionMedium" color="primary">
              Maximum reached
            </AppText>
            <AppText variant="caption" color="textMuted">
              Remove one to add another ({value.length}/{maxCount})
            </AppText>
          </View>
        </View>
      )}

      {/* ── Selected chips ──────────────────────────────────── */}
      {value.length > 0 && (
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
                style={{ padding: 2 }}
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
      )}
    </View>
  );
}
