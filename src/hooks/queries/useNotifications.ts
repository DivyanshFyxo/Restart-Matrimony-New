/** Compatibility exports; hooks live with the notifications feature. */
export {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationDeviceTokens,
  useNotificationPreferences,
  useNotificationUnreadCount,
  useNotifications,
  useRegisterNotificationDeviceToken,
  useRemoveAllNotificationDeviceTokens,
  useRemoveNotificationDeviceToken,
  useUpdateNotificationPreferences,
} from '@/api/notifications/hooks/useNotifications';
