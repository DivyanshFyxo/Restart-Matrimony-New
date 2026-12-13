export type ChatPageParams = { page?: number; limit?: number };
export type ConversationsParams = ChatPageParams & { unreadOnly?: boolean };

export interface ChatProfile {
  id?: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  profilePhoto?: string | null;
  displayPicture?: string | null;
  [key: string]: unknown;
}

export interface ChatConversation {
  id?: string;
  conversationId?: string;
  userId?: string;
  otherUserId?: string;
  user?: ChatProfile;
  otherUser?: ChatProfile;
  profile?: ChatProfile;
  lastMessage?:
    | {
        id?: string;
        text?: string;
        message?: string;
        content?: string;
        createdAt?: string;
        updatedAt?: string;
      }
    | string
    | null;
  unreadCount?: number;
  lastMessageAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface ChatMessageRecord {
  id?: string;
  senderId?: string;
  sender?: ChatProfile;
  message?: string;
  text?: string;
  content?: string;
  createdAt?: string;
  sentAt?: string;
  [key: string]: unknown;
}

export interface ChatPage<T> {
  items: T[];
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  [key: string]: unknown;
}
