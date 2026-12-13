export type CallType = 'missed' | 'incoming' | 'outgoing';
export type MessageStatus = 'sent' | 'delivered' | 'read';
export type MessageTabType = 'all' | 'unread' | 'calls';

export interface MessageItem {
  id: string;
  /** Backend conversation ID used by history and socket message events. */
  conversationId?: string;
  avatarUri?: string;
  name: string;
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  isOnline?: boolean;
  messageStatus?: MessageStatus;
  isCall?: boolean;
  callType?: CallType;
  callDuration?: string;
}

export type ChatMessage = { id: string; text: string; time: string; dayLabel?: string; from: 'me' | 'them'; isRead?: boolean };

export function getDayLabel(timestamp: string): string {
  return timestamp.split('·')[0]?.trim() || 'Earlier';
}

export function getTimeLabel(timestamp: string): string {
  const parts = timestamp.split('·').map((part) => part.trim());
  return parts[1] ?? parts[0] ?? '';
}
