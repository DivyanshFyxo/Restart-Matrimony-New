import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useCallback, useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { DateField } from '@/components/auth/DateField';
import { AppText } from '@/components/ui/AppText';
import { Input } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/SelectField';
import { TextArea } from '@/components/ui/TextArea';
import { useSystemArtifact } from '@/api/meta/hooks/useSystemArtifact';
import type {
  ChoiceOption,
  EditProfileDraft,
  EditProfileErrors,
  EditProfileValue,
  ProfileField,
} from '@/schemas/editProfile';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

/* ────────────────────────────────────────────────────────────────────────────
 * Types
 * ──────────────────────────────────────────────────────────────────────────── */

type TextFieldDef = Extract<ProfileField, { type: 'text' }>;
type TextAreaFieldDef = Extract<ProfileField, { type: 'textarea' }>;
type DateFieldDef = Extract<ProfileField, { type: 'date' }>;
type NoteFieldDef = Extract<ProfileField, { type: 'note' }>;
type SingleFieldDef = Extract<ProfileField, { type: 'single' }>;
type MultiFieldDef = Extract<ProfileField, { type: 'multi' }>;
type OnChange = (key: string, value: EditProfileValue) => void;

type FieldProps<F extends ProfileField> = {
  field: F;
  value: EditProfileValue;
  error?: string;
  onChange: OnChange;
};

const EMPTY_ERRORS: EditProfileErrors = {};
const EMPTY_LIST: string[] = [];


function useFieldOptions(field: { artifactKey?: string; options: ChoiceOption[] }) {
  const apiOptions = useSystemArtifact(field.artifactKey);
  return field.artifactKey ? apiOptions : field.options;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Shared pieces
 * ──────────────────────────────────────────────────────────────────────────── */

const FieldHeader = memo(function FieldHeader({
  label,
  required,
  caption,
}: {
  label: string;
  required?: boolean;
  caption?: string;
}) {
  const t = useAppTheme();
  if (!label && !caption) return null;
  return (
    <View style={{ marginBottom: t.spacing.sm + 2, gap: 2 }}>
      {!!label && (
        <View style={{ flexDirection: 'row' }}>
          <AppText variant="bodyMedium" maxFontSizeMultiplier={t.maxFontScale}>
            {label}
          </AppText>
          {required ? (
            <AppText variant="bodyMedium" color="primary">
              {' '}
              *
            </AppText>
          ) : null}
        </View>
      )}
      {!!caption && (
        <AppText variant="caption" color="textMuted" maxFontSizeMultiplier={t.maxFontScale}>
          {caption}
        </AppText>
      )}
    </View>
  );
});

/** Red message with an icon. Fades in when it appears. */
const FieldError = memo(function FieldError({ message }: { message?: string }) {
  const t = useAppTheme();
  if (!message) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.xs + 1,
        marginTop: t.spacing.sm,
      }}
    >
      <Ionicons name="alert-circle" size={t.iconSizes.xs + 2} color={t.colors.danger} />
      <AppText variant="caption" color="danger" style={{ flex: 1 }}>
        {message}
      </AppText>
    </Animated.View>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * Selection controls
 * ──────────────────────────────────────────────────────────────────────────── */

/** Pill used for "chips" layouts (single and multiple choice). */
const OptionChip = memo(function OptionChip({
  option,
  selected,
  role,
  showCheck,
  onSelect,
}: {
  option: ChoiceOption;
  selected: boolean;
  role: 'radio' | 'checkbox';
  showCheck?: boolean;
  onSelect: (value: string) => void;
}) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    chip: {
      minHeight: th.minTouchTarget - 4,
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.xs + 1,
      paddingHorizontal: th.spacing.md + 2,
      borderRadius: th.radii.pill,
      borderWidth: 1,
    },
    on: { borderColor: th.colors.primary, backgroundColor: th.colors.primary, ...th.shadows.sm },
    off: { borderColor: th.colors.cardBorder, backgroundColor: th.colors.card },
    pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  }));

  const iconName = showCheck && selected ? 'checkmark-circle' : option.icon;

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={option.label}
      accessibilityState={role === 'checkbox' ? { checked: selected } : { selected }}
      onPress={() => onSelect(option.value)}
      style={({ pressed }) => [styles.chip, selected ? styles.on : styles.off, pressed && styles.pressed]}
    >
      {iconName ? (
        <Ionicons
          name={iconName as never}
          size={t.iconSizes.xs + 2}
          color={selected ? t.colors.textInverse : t.colors.textMuted}
        />
      ) : null}
      <AppText
        variant="captionMedium"
        maxFontSizeMultiplier={t.maxFontScale}
        style={{ color: selected ? t.colors.textInverse : t.colors.text }}
      >
        {option.label}
      </AppText>
    </Pressable>
  );
});

/** Full-width card used for the "list" layout (radio style). */
const ChoiceTile = memo(function ChoiceTile({
  option,
  selected,
  onSelect,
}: {
  option: ChoiceOption;
  selected: boolean;
  onSelect: (value: string) => void;
}) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    tile: {
      minHeight: th.minTouchTarget + 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.md,
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.sm + 2,
      borderRadius: th.radii.lg,
    },
    off: { borderWidth: 1, borderColor: th.colors.cardBorder, backgroundColor: th.colors.card },
    on: {
      borderWidth: 1.5,
      borderColor: th.colors.primary,
      backgroundColor: th.colors.primarySoft,
    },
    pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
    icon: {
      width: th.ms(40),
      height: th.ms(40),
      borderRadius: th.radii.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: { flex: 1, gap: 2 },
    radio: {
      width: th.ms(22),
      height: th.ms(22),
      borderRadius: th.radii.pill,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }));

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={option.label}
      accessibilityHint={option.description}
      accessibilityState={{ selected }}
      onPress={() => onSelect(option.value)}
      style={({ pressed }) => [styles.tile, selected ? styles.on : styles.off, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: selected ? t.colors.primary : t.colors.surface },
        ]}
      >
        <Ionicons
          name={(option.icon ?? 'person-outline') as never}
          size={t.iconSizes.md - 4}
          color={selected ? t.colors.textInverse : t.colors.textMuted}
        />
      </View>
      <View style={styles.texts}>
        <AppText
          variant="bodyMedium"
          maxFontSizeMultiplier={t.maxFontScale}
          style={{ color: selected ? t.colors.primary : t.colors.text }}
        >
          {option.label}
        </AppText>
        {option.description ? (
          <AppText variant="caption" color="textMuted" maxFontSizeMultiplier={t.maxFontScale}>
            {option.description}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.radio,
          {
            borderColor: selected ? t.colors.primary : t.colors.cardBorder,
            backgroundColor: selected ? t.colors.primary : 'transparent',
          },
        ]}
      >
        {selected ? (
          <Animated.View entering={ZoomIn.duration(160)}>
            <Ionicons name="checkmark" size={t.iconSizes.xs - 1} color={t.colors.textInverse} />
          </Animated.View>
        ) : null}
      </View>
    </Pressable>
  );
});

/** Square-ish tile used for the "grid" layout (checkbox style). */
const MultiTile = memo(function MultiTile({
  option,
  active,
  disabled,
  onToggle,
}: {
  option: ChoiceOption;
  active: boolean;
  disabled: boolean;
  onToggle: (value: string) => void;
}) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    tile: {
      minHeight: th.ms(54),
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.sm,
      paddingHorizontal: th.spacing.sm + 2,
      borderRadius: th.radii.lg,
    },
    off: { borderWidth: 1, borderColor: th.colors.cardBorder, backgroundColor: th.colors.card },
    on: { borderWidth: 1.5, borderColor: th.colors.primary, backgroundColor: th.colors.primarySoft },
    icon: {
      width: th.ms(30),
      height: th.ms(30),
      borderRadius: th.radii.sm + 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  }));

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={option.label}
      accessibilityState={{ checked: active, disabled }}
      disabled={disabled}
      onPress={() => onToggle(option.value)}
      style={({ pressed }) => [
        styles.tile,
        active ? styles.on : styles.off,
        disabled && { opacity: 0.45 },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: active ? t.colors.primary + '1F' : t.colors.surface },
        ]}
      >
        <Ionicons
          name={(option.icon ?? 'ellipse-outline') as never}
          size={t.iconSizes.xs + 3}
          color={active ? t.colors.primary : t.colors.textMuted}
        />
      </View>
      <AppText
        variant="bodyMedium"
        numberOfLines={2}
        maxFontSizeMultiplier={t.maxFontScale}
        style={{ flex: 1, color: active ? t.colors.primary : t.colors.text }}
      >
        {option.label}
      </AppText>
      {active ? (
        <Animated.View entering={ZoomIn.duration(160)}>
          <Ionicons name="checkmark-circle" size={t.iconSizes.sm} color={t.colors.primary} />
        </Animated.View>
      ) : null}
    </Pressable>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * One component per field type. Each receives only its own value and error,
 * so typing in one field does not re-render the others.
 * ──────────────────────────────────────────────────────────────────────────── */

const TextFieldView = memo(function TextFieldView({
  field,
  value,
  error,
  onChange,
}: FieldProps<TextFieldDef>) {
  const t = useAppTheme();
  return (
    <Input
      label={field.label}
      required={field.required}
      helperText={field.caption}
      error={error}
      value={typeof value === 'string' ? value : ''}
      onChangeText={(text: string) => onChange(field.key, text)}
      placeholder={field.placeholder}
      keyboardType={field.keyboardType}
      autoCapitalize={field.autoCapitalize}
      maxLength={field.maxLength}
      size="md"
      left={
        field.icon ? (
          <Ionicons name={field.icon as never} size={t.iconSizes.sm - 1} color={t.colors.textMuted} />
        ) : undefined
      }
    />
  );
});

const TextAreaView = memo(function TextAreaView({
  field,
  value,
  error,
  onChange,
}: FieldProps<TextAreaFieldDef>) {
  const rows = field.numberOfLines ?? 3;
  return (
    <TextArea
      label={field.label}
      required={field.required}
      helperText={field.caption}
      error={error}
      value={typeof value === 'string' ? value : ''}
      onChangeText={(text: string) => onChange(field.key, text)}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      minRows={rows}
      maxRows={rows + 3}
      showCount={Boolean(field.maxLength)}
    />
  );
});

const DateFieldView = memo(function DateFieldView({
  field,
  value,
  error,
  onChange,
}: FieldProps<DateFieldDef>) {
  return (
    <View>
      <FieldHeader label={field.label} required={field.required} caption={field.caption} />
      <DateField
        value={typeof value === 'string' ? value : ''}
        onChange={(date: string) => onChange(field.key, date)}
        error={error}
      />
    </View>
  );
});

const NoteView = memo(function NoteView({ field }: { field: NoteFieldDef }) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    box: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: th.spacing.sm + 2,
      padding: th.spacing.md,
      borderRadius: th.radii.lg,
      backgroundColor: th.colors.primarySoft,
      borderWidth: th.hairline,
      borderColor: th.colors.primary + '26',
    },
    iconBox: {
      width: th.ms(30),
      height: th.ms(30),
      borderRadius: th.ms(15),
      backgroundColor: th.colors.primary + '1A',
      alignItems: 'center',
      justifyContent: 'center',
    },
  }));
  return (
    <View style={styles.box} accessible accessibilityLabel={field.text}>
      <View style={styles.iconBox}>
        <Ionicons
          name={(field.icon ?? 'information-circle-outline') as never}
          size={t.iconSizes.sm}
          color={t.colors.primary}
        />
      </View>
      <AppText
        variant="caption"
        color="primary"
        maxFontSizeMultiplier={t.maxFontScale}
        style={{ flex: 1, lineHeight: Math.round(t.fs(12) * 1.5), paddingTop: 2 }}
      >
        {field.text}
      </AppText>
    </View>
  );
});

/** Bottom-sheet dropdown (single or multiple). Options come from the backend. */
const DynamicSelectField = memo(function DynamicSelectField({
  field,
  value,
  error,
  onChange,
  multiple,
}: FieldProps<SingleFieldDef | MultiFieldDef> & { multiple?: boolean }) {
  const options = useFieldOptions(field);
  const searchable = 'searchable' in field ? field.searchable : undefined;

  const handleChange = useCallback(
    (next: string | string[]) => onChange(field.key, next),
    [field.key, onChange],
  );

  return (
    <SelectField
      label={field.label}
      required={field.required}
      helperText={field.caption}
      error={error}
      multiple={multiple}
      searchable={searchable}
      maxSelections={multiple && 'maxSelections' in field ? field.maxSelections : undefined}
      value={
        multiple
          ? Array.isArray(value)
            ? value
            : EMPTY_LIST
          : typeof value === 'string'
            ? value
            : undefined
      }
      options={options}
      onChange={handleChange}
      icon={field.icon}
    />
  );
});

/** Single choice shown as cards (list) or pills (chips). */
const SingleChoiceView = memo(function SingleChoiceView({
  field,
  value,
  error,
  onChange,
}: FieldProps<SingleFieldDef>) {
  const t = useAppTheme();
  const options = useFieldOptions(field);
  const asChips = field.layout === 'chips';

  const select = useCallback(
    (next: string) => {
      selectionHaptic();
      onChange(field.key, next);
    },
    [field.key, onChange],
  );

  return (
    <View>
      <FieldHeader label={field.label} required={field.required} caption={field.caption} />
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={field.label}
        style={
          asChips
            ? { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }
            : { gap: t.spacing.sm }
        }
      >
        {options.map((option) =>
          asChips ? (
            <OptionChip
              key={option.value}
              option={option}
              selected={value === option.value}
              role="radio"
              onSelect={select}
            />
          ) : (
            <ChoiceTile
              key={option.value}
              option={option}
              selected={value === option.value}
              onSelect={select}
            />
          ),
        )}
      </View>
      <FieldError message={error} />
    </View>
  );
});

/** Multiple choice shown as tiles (grid) or pills (chips), with a counter. */
const MultiChoiceView = memo(function MultiChoiceView({
  field,
  value,
  error,
  onChange,
}: FieldProps<MultiFieldDef>) {
  const t = useAppTheme();
  const options = useFieldOptions(field);
  const selected = Array.isArray(value) ? value : EMPTY_LIST;
  const asChips = field.layout === 'chips';

  // Keeps `toggle` the same function between renders, so tiles that did not
  // change are not re-rendered.
  const selectedRef = useRef(selected);
  useEffect(() => { selectedRef.current = selected; }, [selected]);

  const toggle = useCallback(
    (optionValue: string) => {
      selectionHaptic();
      const current = selectedRef.current;
      const next = current.includes(optionValue)
        ? current.filter((item) => item !== optionValue)
        : [...current, optionValue];
      selectedRef.current = next;
      onChange(
        field.key,
        next,
      );
    },
    [field.key, onChange],
  );

  const max = field.maxSelections;
  const min = field.minSelections;
  const atMax = Boolean(max && selected.length >= max);
  const reachedMin = !min || selected.length >= min;
  const half = t.spacing.xs;

  const hint = error
    ? undefined
    : min && !reachedMin
      ? `Choose at least ${min}`
      : atMax
        ? 'Maximum reached'
        : undefined;

  return (
    <View>
      <FieldHeader label={field.label} required={field.required} caption={field.caption} />

      {asChips ? (
        <View
          accessibilityLabel={field.label}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm }}
        >
          {options.map((option) => (
            <OptionChip
              key={option.value}
              option={option}
              selected={selected.includes(option.value)}
              role="checkbox"
              showCheck
              onSelect={toggle}
            />
          ))}
        </View>
      ) : (
        <View
          accessibilityLabel={field.label}
          style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -half }}
        >
          {options.map((option) => {
            const active = selected.includes(option.value);
            return (
              <View key={option.value} style={{ width: '50%', padding: half }}>
                <MultiTile
                  option={option}
                  active={active}
                  disabled={!active && atMax}
                  onToggle={toggle}
                />
              </View>
            );
          })}
        </View>
      )}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: t.spacing.sm,
          minHeight: t.ms(20),
        }}
      >
        <View style={{ flex: 1 }}>
          {error ? (
            <FieldError message={error} />
          ) : hint ? (
            <AppText variant="caption" color={atMax ? 'primary' : 'textMuted'}>
              {hint}
            </AppText>
          ) : null}
        </View>
        {max ? (
          <View
            accessible
            accessibilityLabel={`${selected.length} of ${max} selected`}
            style={{
              paddingHorizontal: t.spacing.sm + 2,
              paddingVertical: 2,
              borderRadius: t.radii.pill,
              backgroundColor: reachedMin ? t.colors.primary + '16' : t.colors.surface,
            }}
          >
            <AppText
              variant="captionMedium"
              style={{ color: reachedMin ? t.colors.primary : t.colors.textMuted }}
            >
              {selected.length}/{max}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * Field switch and public component
 * ──────────────────────────────────────────────────────────────────────────── */

const FieldRenderer = memo(function FieldRenderer({
  field,
  value,
  error,
  onChange,
}: FieldProps<ProfileField>) {
  switch (field.type) {
    case 'text':
      return <TextFieldView field={field} value={value} error={error} onChange={onChange} />;
    case 'textarea':
      return <TextAreaView field={field} value={value} error={error} onChange={onChange} />;
    case 'date':
      return <DateFieldView field={field} value={value} error={error} onChange={onChange} />;
    case 'note':
      return <NoteView field={field} />;
    case 'single':
      return field.layout === 'dropdown' ? (
        <DynamicSelectField field={field} value={value} error={error} onChange={onChange} />
      ) : (
        <SingleChoiceView field={field} value={value} error={error} onChange={onChange} />
      );
    case 'multi':
      return field.layout === 'dropdown' ? (
        <DynamicSelectField field={field} value={value} error={error} onChange={onChange} multiple />
      ) : (
        <MultiChoiceView field={field} value={value} error={error} onChange={onChange} />
      );
  }
});

type ProfileFieldsProps = {
  fields: ProfileField[];
  draft: EditProfileDraft;
  errors?: EditProfileErrors;
  /**
   * Pass a stable function (wrap it in `useCallback`), otherwise every field
   * re-renders on each change.
   */
  onChange: OnChange;
};

/** Renders every field declared in PROFILE_STEPS through shared form controls. */
export function ProfileFields({
  fields,
  draft,
  errors = EMPTY_ERRORS,
  onChange,
}: ProfileFieldsProps) {
  const { spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.lg + 2 }}>
      {fields.map((field) => (
        <FieldRenderer
          key={field.key}
          field={field}
          value={draft[field.key] ?? ''}
          error={errors[field.key]}
          onChange={onChange}
        />
      ))}
    </View>
  );
}
