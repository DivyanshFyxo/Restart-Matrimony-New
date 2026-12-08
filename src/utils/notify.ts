import { Alert, Platform } from 'react-native';

/**
 * Lightweight user notice. Native uses Alert; web logs (react-native-web's Alert is a no-op).
 * Swap for a toast library later without touching call sites.
 */
export function notify(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    console.info(`[notice] ${title}${message ? `: ${message}` : ''}`);
    return;
  }
  Alert.alert(title, message);
}

export function comingSoon(feature: string): void {
  notify(feature, 'Coming soon.');
}
