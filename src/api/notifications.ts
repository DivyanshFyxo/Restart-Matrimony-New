/** Compatibility exports; implementations live with the notifications feature. */
export { notificationsApi } from './notifications/api/notifications.api';
export type {
  Notification,
  NotificationType,
  NotificationsParams,
  NotificationsResponse,
  RegisterDeviceToken,
  UpdateNotificationPreferences,
} from './notifications/api/notifications.type';
