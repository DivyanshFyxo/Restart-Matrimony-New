export type NotificationType = 'interest' | 'match' | 'like' | 'system';
export interface NotificationItem {
  id: string;
  type: NotificationType;
  avatarUri?: string;
  name: string;
  description: string;
  timestamp: string;
  isRead: boolean;
  profileId?: string;
  interestId?: string;
}

export function getNotificationDay(timestamp: string): string {
  return timestamp.split(' at ')[0]?.trim() || 'Earlier';
}

export function getNotificationTime(timestamp: string): string {
  const parts = timestamp.split(' at ');
  return parts[1] ?? parts[0] ?? '';
}
