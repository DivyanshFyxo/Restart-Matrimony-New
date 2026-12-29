import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Vibration on everyday taps: tabs, chips, rows, buttons and swipes. Off, so
 * the phone only vibrates for results that matter (success and error below).
 */
const TAP_HAPTICS: boolean = false;

/** Tab / chip / list-item selection tap. */
export function selectionHaptic(): void {
  if (!TAP_HAPTICS || Platform.OS === 'web') return;
  void Haptics.selectionAsync().catch(() => {});
}

/** Light tap on buttons, toggles, etc. */
export function lightImpactHaptic(): void {
  if (!TAP_HAPTICS || Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Medium tap — confirmations, card flips. */
export function mediumImpactHaptic(): void {
  if (!TAP_HAPTICS || Platform.OS === 'web') return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

/** Pass-through for configurable haptic style (Button component). */
export function safeImpactHaptic(style: Haptics.ImpactFeedbackStyle): void {
  if (!TAP_HAPTICS || Platform.OS === 'web') return;
  void Haptics.impactAsync(style).catch(() => {});
}

/** Success notification — interest sent, match confirmed. */
export function successNotificationHaptic(): void {
  if (Platform.OS === 'web') return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Error notification — failed action, validation error. */
export function errorNotificationHaptic(): void {
  if (Platform.OS === 'web') return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}
