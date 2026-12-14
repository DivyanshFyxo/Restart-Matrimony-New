import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

import { notificationsApi } from '@/api/notifications/api/notifications.api';
import { useAuthStore } from '@/store/authStore';
import { notify } from '@/utils/notify';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowInAppNotification: true,
  }),
});

/** Map Expo's platform string to what the backend expects. */
function getDeviceType(): 'IOS' | 'ANDROID' | 'WEB' {
  if (Platform.OS === 'android') return 'ANDROID';
  if (Platform.OS === 'ios') return 'IOS';
  return 'WEB';
}

/**
 * Register for push notifications and upload the Expo push token to the backend.
 *
 * On Android this requires Firebase/FCM to be configured (`google-services.json`
 * in the project + `googleServicesFile` in app.json). If Firebase is not set up
 * the token fetch is skipped gracefully — local (in-app) notifications still work.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (finalStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    notify('Notifications disabled', 'You will not receive new message alerts.');
    return null;
  }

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

  const userId = useAuthStore.getState().user?.id;
  if (token && userId) {
    try {
      await notificationsApi.registerDeviceToken({
        token,
        deviceType: getDeviceType(),
      });
    } catch {
      // Token registration is best-effort; notifications still work locally.
    }
  }

  return token;
}

export function getPushNotificationPermissions() {
  return Notifications.getPermissionsAsync();
}
