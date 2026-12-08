import { Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

type FieldLabelProps = { label?: string; required?: boolean; nativeID?: string };

export function FieldLabel({ label, required, nativeID }: FieldLabelProps) {
  if (!label) return null;
  return (
    <Text nativeID={nativeID} className="mb-1.5 font-poppins-medium text-[13px] text-ink dark:text-night-text">
      {label}
      {required ? <Text className="text-primary"> *</Text> : null}
    </Text>
  );
}

type FieldMessageProps = { error?: string; helperText?: string; right?: string };

/** Error (animated in) or helper text under a field, with an optional right-aligned note like a counter. */
export function FieldMessage({ error, helperText, right }: FieldMessageProps) {
  if (!error && !helperText && !right) return null;
  return (
    <View className="mt-1.5 flex-row items-start gap-2">
      <View className="flex-1">
        {error ? (
          <Animated.View entering={FadeInUp.duration(180)}>
            <Text accessibilityRole="alert" className="font-poppins text-xs text-danger">
              {error}
            </Text>
          </Animated.View>
        ) : helperText ? (
          <Text className="font-poppins text-xs text-ink-muted dark:text-night-muted">{helperText}</Text>
        ) : null}
      </View>
      {right ? <Text className="font-poppins text-xs text-ink-muted dark:text-night-muted">{right}</Text> : null}
    </View>
  );
}

/** Form-level error box (e.g. a failed API call). */
export function FormErrorBanner({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <Animated.View entering={FadeInUp.duration(200)}>
      <View className="mb-4 rounded-xl bg-primary-soft px-4 py-3 dark:bg-night-elevated">
        <Text accessibilityRole="alert" className="font-poppins text-[13px] text-danger">
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}
