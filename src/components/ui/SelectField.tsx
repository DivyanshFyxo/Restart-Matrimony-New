import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { ChoiceOption } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

import { AppText } from './AppText';
import { EmptyState } from './EmptyState';
import { Button } from './Button';
import { useFieldColors } from './fieldColors';
import { FieldLabel, FieldMessage } from './FieldMessage';
import { Input } from './Input';

export type SelectFieldProps = {
  label?: string;
  value: string | string[] | undefined;
  options: ChoiceOption[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  searchable?: boolean;
  placeholder?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  icon?: string;
  maxSelections?: number;
  /** Text for a value whose option is not loaded yet (e.g. the name behind an id). */
  fallbackLabel?: string;
  /** Hides the clear button when the value can be changed but not removed. */
  clearable?: boolean;
};

/** Longer lists get a search box unless the caller decides otherwise. */
const SEARCH_THRESHOLD = 10;

const SHEET_DURATION = 240;
const FIELD_DURATION = 160;

type OptionRowProps = {
  option: ChoiceOption;
  active: boolean;
  blocked: boolean;
  multiple: boolean;
  onPress: () => void;
};

/**
 * One row in the picker sheet.
 * Layout lives on an inner View (not on the Pressable) so the row always lays out
 * horizontally: [icon] [label ........] [radio / checkbox].
 */
function OptionRow({ option, active, blocked, multiple, onPress }: OptionRowProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const [pressed, setPressed] = useState(false);

  const indicatorSize = ms(22);
  const indicatorRadius = multiple ? ms(7) : indicatorSize / 2;

  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityLabel={option.label}
      accessibilityState={
        multiple ? { checked: active, disabled: blocked } : { selected: active, disabled: blocked }
      }
      disabled={blocked}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{ borderRadius: radii.md, marginBottom: spacing.xxs }}
    >
      <View
        style={{
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: active ? colors.primary : 'transparent',
          backgroundColor: active ? colors.primarySoft : pressed ? colors.surface : 'transparent',
          opacity: blocked ? 0.4 : 1,
        }}
      >
        {option.icon ? (
          <View
            style={{
              width: ms(36),
              height: ms(36),
              borderRadius: radii.md,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: spacing.md,
              backgroundColor: active ? colors.card : colors.surface,
            }}
          >
            <Ionicons
              name={option.icon as never}
              size={ms(18)}
              color={active ? colors.primary : colors.textMuted}
            />
          </View>
        ) : null}

        <View style={{ flex: 1, marginRight: spacing.md }}>
          <AppText variant="body" color={active ? 'primary' : 'text'} numberOfLines={2}>
            {option.label}
          </AppText>
          {option.description ? (
            <AppText variant="caption" color="textMuted" numberOfLines={1} style={{ marginTop: 2 }}>
              {option.description}
            </AppText>
          ) : null}
        </View>

        <View
          style={{
            width: indicatorSize,
            height: indicatorSize,
            borderRadius: indicatorRadius,
            borderWidth: 1.5,
            alignItems: 'center',
            justifyContent: 'center',
            borderColor: active ? colors.primary : colors.border,
            backgroundColor: active && multiple ? colors.primary : 'transparent',
          }}
        >
          {active && multiple ? (
            <Ionicons name="checkmark" size={ms(14)} color={colors.textInverse} />
          ) : null}
          {active && !multiple ? (
            <View
              style={{
                width: ms(12),
                height: ms(12),
                borderRadius: ms(6),
                backgroundColor: colors.primary,
              }}
            />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Select field with a bottom-sheet picker.
 *
 * - Single mode: tap a row, it selects and the sheet closes.
 * - Multiple mode: tap rows to build a draft, then Apply. Closing the sheet discards the draft.
 */
export function SelectField({
  label,
  value,
  options,
  onChange,
  multiple = false,
  searchable: searchableProp,
  placeholder = 'Select an option',
  helperText,
  error,
  required,
  disabled = false,
  icon,
  maxSelections,
  fallbackLabel,
  clearable = true,
}: SelectFieldProps) {
  const searchable = searchableProp ?? options.length > SEARCH_THRESHOLD;
  const { colors, spacing, radii, ms } = useAppTheme();
  const field = useFieldColors();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const labelId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<string[]>([]);

  const selected = useMemo(() => {
    const values = multiple
      ? Array.isArray(value) ? value : []
      : typeof value === 'string' && value.length > 0 ? [value] : [];
    return values.map((item) => {
      const normalized = item.trim().toLocaleLowerCase();
      return options.find((option) =>
        option.value.trim().toLocaleLowerCase() === normalized ||
        option.label.trim().toLocaleLowerCase() === normalized,
      )?.value ?? item;
    });
  }, [multiple, options, value]);

  const labelFor = useCallback(
    (optionValue: string) => options.find((option) => option.value === optionValue)?.label ?? fallbackLabel ?? optionValue,
    [fallbackLabel, options],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => {
      const haystack = [option.label, option.value, option.description ?? '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [options, query]);

  const hasValue = selected.length > 0;
  const isInvalid = Boolean(error);
  const current = multiple ? draft : selected;
  const limitReached = Boolean(multiple && maxSelections && draft.length >= maxSelections);

  /* ───────────── animation ───────────── */

  const focus = useSharedValue(0);
  const errorProgress = useSharedValue(isInvalid ? 1 : 0);
  const chevron = useSharedValue(0);
  const sheetY = useSharedValue(windowHeight);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    errorProgress.set(withTiming(isInvalid ? 1 : 0, { duration: 180 }));
  }, [errorProgress, isInvalid]);

  useEffect(() => {
    chevron.set(withTiming(visible ? 180 : 0, { duration: 180 }));
  }, [chevron, visible]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const frameStyle = useAnimatedStyle(() => {
    const base = interpolateColor(focus.get(), [0, 1], [field.idle, field.focus]);
    return { borderColor: interpolateColor(errorProgress.get(), [0, 1], [base, field.error]) };
  });

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${chevron.get()}deg` }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: sheetY.get() }] }));

  /* ───────────── actions ───────────── */

  const open = () => {
    if (disabled) return;
    selectionHaptic();
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setQuery('');
    setDraft(selected);
    sheetY.set(windowHeight);
    backdrop.set(0);
    focus.set(withTiming(1, { duration: FIELD_DURATION }));
    setVisible(true);
    // Run after the modal mounts so the slide-in is visible.
    requestAnimationFrame(() => {
      sheetY.set(withTiming(0, { duration: SHEET_DURATION, easing: Easing.out(Easing.cubic) }));
      backdrop.set(withTiming(1, { duration: SHEET_DURATION }));
    });
  };

  const dismiss = useCallback(() => {
    focus.set(withTiming(0, { duration: FIELD_DURATION }));
    sheetY.set(withTiming(windowHeight, { duration: 200, easing: Easing.in(Easing.cubic) }));
    backdrop.set(withTiming(0, { duration: 200 }));
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setVisible(false);
      setQuery('');
    }, 210);
  }, [backdrop, focus, sheetY, windowHeight]);

  const cancel = () => {
    selectionHaptic();
    dismiss();
  };

  const apply = () => {
    selectionHaptic();
    onChange(draft);
    dismiss();
  };

  const toggle = (option: ChoiceOption) => {
    if (!multiple) {
      selectionHaptic();
      onChange(option.value);
      dismiss();
      return;
    }
    const isSelected = draft.includes(option.value);
    if (!isSelected && maxSelections && draft.length >= maxSelections) return;
    selectionHaptic();
    setDraft(isSelected ? draft.filter((item) => item !== option.value) : [...draft, option.value]);
  };

  const clearField = () => {
    selectionHaptic();
    onChange(multiple ? [] : '');
  };

  const clearDraft = () => {
    selectionHaptic();
    setDraft([]);
  };

  /* ───────────── trigger ───────────── */

  const summary = hasValue ? selected.map(labelFor).join(', ') : placeholder;

  const renderTriggerValue = () => {
    if (!hasValue) {
      return (
        <AppText variant="body" color="textMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
          {placeholder}
        </AppText>
      );
    }
    if (!multiple) {
      return (
        <AppText variant="body" numberOfLines={1} style={{ flexShrink: 1 }}>
          {labelFor(selected[0] ?? '')}
        </AppText>
      );
    }
    const shown = selected.slice(0, 2);
    const extra = selected.length - shown.length;
    return (
      <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        {shown.map((item) => (
          <View
            key={item}
            style={{
              flexShrink: 1,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
              borderRadius: radii.pill,
              backgroundColor: colors.primarySoft,
            }}
          >
            <AppText variant="captionMedium" color="primary" numberOfLines={1}>
              {labelFor(item)}
            </AppText>
          </View>
        ))}
        {extra > 0 ? (
          <AppText variant="captionMedium" color="primary">
            +{extra}
          </AppText>
        ) : null}
      </View>
    );
  };

  /* ───────────── sheet rows ───────────── */

  const renderRow = ({ item: option }: { item: ChoiceOption }) => {
    const active = current.includes(option.value);
    const blocked = !active && limitReached;
    return (
      <OptionRow
        option={option}
        active={active}
        blocked={blocked}
        multiple={multiple}
        onPress={() => toggle(option)}
      />
    );
  };

  const subtitle = multiple
    ? maxSelections
      ? `${draft.length} of ${maxSelections} selected`
      : draft.length > 0
        ? `${draft.length} selected`
        : 'Choose one or more'
    : 'Choose one option';

  return (
    <View>
      <FieldLabel label={label} required={required} nativeID={labelId} />

      <Animated.View
        style={[
          {
            minHeight: 52,
            borderWidth: 1.5,
            borderRadius: radii.md,
            backgroundColor: disabled ? field.disabledBackground : field.background,
            opacity: disabled ? 0.7 : 1,
          },
          frameStyle,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label ?? placeholder}: ${summary}`}
          accessibilityLabelledBy={label ? labelId : undefined}
          accessibilityState={{ disabled, expanded: visible }}
          onPress={open}
          style={{
            minHeight: 49,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
          }}
        >
          {icon ? <Ionicons name={icon as never} size={ms(18)} color={colors.textMuted} /> : null}

          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>{renderTriggerValue()}</View>

          {hasValue && !disabled && clearable ? (
            <Pressable
              onPress={clearField}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Clear ${label ?? 'selection'}`}
            >
              <Ionicons name="close-circle" size={ms(18)} color={colors.textMuted} />
            </Pressable>
          ) : null}

          <Animated.View style={chevronStyle}>
            <Ionicons name="chevron-down" size={ms(18)} color={colors.textMuted} />
          </Animated.View>
        </Pressable>
      </Animated.View>

      <FieldMessage error={error} helperText={helperText} />

      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={cancel}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View
            pointerEvents="box-none"
            style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backdropStyle]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close selection"
              onPress={cancel}
              style={{ flex: 1, backgroundColor: 'rgba(12,8,18,0.5)' }}
            />
          </Animated.View>

          <Animated.View style={[{ maxHeight: '85%' }, sheetStyle]}>
            <View
              style={{
                flexShrink: 1,
                backgroundColor: colors.card,
                borderTopLeftRadius: radii.xxl,
                borderTopRightRadius: radii.xxl,
                paddingTop: spacing.sm,
                shadowColor: colors.shadow,
                shadowOpacity: 0.18,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: -6 },
                elevation: 16,
              }}
            >
              {/* grab handle */}
              <View
                style={{
                  width: ms(36),
                  height: ms(4),
                  borderRadius: radii.pill,
                  backgroundColor: colors.border,
                  alignSelf: 'center',
                  marginBottom: spacing.sm,
                }}
              />

              {/* header */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  paddingHorizontal: spacing.lg,
                  paddingBottom: spacing.md,
                }}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="h3" style={{ fontWeight: '700' }} numberOfLines={1}>
                    {label || 'Select'}
                  </AppText>
                  <AppText variant="caption" color={limitReached ? 'primary' : 'textMuted'}>
                    {subtitle}
                  </AppText>
                </View>
                <Pressable
                  onPress={cancel}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  style={{
                    width: ms(32),
                    height: ms(32),
                    borderRadius: ms(16),
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.surface,
                  }}
                >
                  <Ionicons name="close" size={ms(18)} color={colors.textMuted} />
                </Pressable>
              </View>

              {/* search */}
              {searchable ? (
                <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
                  <Input
                    size="md"
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search"
                    autoCapitalize="none"
                    autoCorrect={false}
                    left={<Ionicons name="search-outline" size={ms(18)} color={colors.textMuted} />}
                    accessibilityLabel="Search options"
                  />
                </View>
              ) : null}

              <View style={{ height: 1, backgroundColor: colors.cardBorder }} />

              {/* options */}
              <FlatList
                data={filtered}
                // A label can repeat across groups (e.g. education fields).
                keyExtractor={(option, index) => `${option.value}-${index}`}
                renderItem={renderRow}
                extraData={current}
                style={{ flexShrink: 1 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: spacing.md,
                  paddingTop: spacing.sm,
                  paddingBottom: spacing.sm,
                }}
                ListEmptyComponent={
                  <EmptyState compact icon="search-outline" title="No results found" message="Try a different word." />
                }
              />

              {/* footer */}
              {multiple ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    paddingHorizontal: spacing.lg,
                    paddingTop: spacing.md,
                    paddingBottom: insets.bottom + spacing.md,
                    borderTopWidth: 1,
                    borderTopColor: colors.cardBorder,
                    backgroundColor: colors.card,
                  }}
                >
                  <Pressable
                    onPress={clearDraft}
                    disabled={draft.length === 0}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Clear all"
                    style={{ opacity: draft.length === 0 ? 0.4 : 1, paddingHorizontal: spacing.xs }}
                  >
                    <AppText variant="bodyMedium" color="textMuted">
                      Clear all
                    </AppText>
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Button
                      title={draft.length ? `Apply (${draft.length})` : 'Apply'}
                      size="md"
                      shape="pill"
                      onPress={apply}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ height: insets.bottom + spacing.sm }} />
              )}
            </View>
          </Animated.View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
