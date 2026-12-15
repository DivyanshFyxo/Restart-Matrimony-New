import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  IosAuthorizationStatus,
} from 'expo-notifications';
import Constants from 'expo-constants';

import { notificationsApi } from '@/api/notifications/api/notifications.api';
import { useAuthStore } from '@/store/authStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/** Map Expo's platform string to what the backend expects. */
function getDeviceType(): 'IOS' | 'ANDROID' | 'WEB' {
  if (Platform.OS === 'android') return 'ANDROID';
  if (Platform.OS === 'ios') return 'IOS';
  return 'WEB';
}

/** Provisional/ephemeral authorization also lets us display notifications. */
function isPermissionGranted(
  permissions: Notifications.NotificationPermissionsStatus,
): boolean {
  return (
    permissions.granted ||
    permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL ||
    permissions.ios?.status === IosAuthorizationStatus.EPHEMERAL
  );
}

let registrationPromise: Promise<string | null> | null = null;
let registeredForUserId: string | null = null;

/**
 * Ask for notification permission at most once per app session.
 *
 * iOS only shows its permission dialog while the status is undetermined; after
 * a denial it silently returns the existing status. Checking `canAskAgain`
 * prevents pointless re-prompts on every screen/app launch.
 */
async function ensurePermissionAsync(): Promise<boolean> {
  const permissions = await Notifications.getPermissionsAsync();
  if (isPermissionGranted(permissions)) return true;
  if (!permissions.canAskAgain) return false;

  const requested = await Notifications.requestPermissionsAsync();
  return isPermissionGranted(requested);
}

/**
 * Register for push notifications and upload the Expo push token to the backend.
 *
 * Runs once per signed-in user per app session — never on navigation — so the
 * permission prompt and device-token upload don't repeat on every screen.
 *
 * On Android this requires Firebase/FCM to be configured (`google-services.json`
 * in the project + `googleServicesFile` in app.json). If Firebase is not set up
 * the token fetch is skipped gracefully — local (in-app) notifications still work.
 */
export async function registerForPushNotificationsAsync(
  userId?: string,
): Promise<string | null> {
  const resolvedUserId = userId ?? useAuthStore.getState().user?.id;
  if (!resolvedUserId) return null;

  // Reuse the in-flight/finished registration for this user.
  if (registeredForUserId === resolvedUserId && registrationPromise) {
    return registrationPromise;
  }

  registeredForUserId = resolvedUserId;
  registrationPromise = (async () => {
    try {
      // Android 13+ needs a channel before the permission prompt can appear.
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: AndroidImportance.MAX,
        });
      }

      if (!(await ensurePermissionAsync())) return null;

      // On Android without FCM configured, getExpoPushTokenAsync() throws.
      // We catch this so the app keeps running; local notifications still work.
      let token: string | null = null;
      try {
        const projectId =
          (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ??
          (Constants.easConfig?.projectId as string | undefined);

        const result = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined,
        );
        token = result.data;
      } catch (err) {
        console.warn(
          '[Notifications] Push token unavailable — FCM may not be configured for Android:',
          err,
        );
        return null;
      }

      try {
        await notificationsApi.registerDeviceToken({
          token,
          deviceType: getDeviceType(),
        });
      } catch {
        // Token registration is best-effort; notifications still work locally.
      }

      return token;
    } catch (err) {
      console.warn('[Notifications] Registration failed:', err);
      return null;
    }
  })();

  return registrationPromise;
}

export function getPushNotificationPermissions() {
  return Notifications.getPermissionsAsync();
}
