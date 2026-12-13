export type NotificationType =
  | 'interest_received'
  | 'interest_accepted'
  | 'like_received'
  | 'match'
  | 'message'
  | 'system'
  | string;

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  status?: string;
  readAt?: string | null;
  createdAt: string;
  data?: Record<string, unknown>;
}

export interface NotificationsResponse {
  items: Notification[];
  total?: number;
  unreadCount?: number;
  pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
}

export type NotificationsParams = { page?: number; limit?: number; unreadOnly?: boolean };
export type UpdateNotificationPreferences = {
  notificationsEnabled: boolean;
  preferences: Record<string, boolean>;
};
export type RegisterDeviceToken = {
  token: string;
  deviceType: 'ANDROID' | 'IOS' | 'WEB';
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
};
