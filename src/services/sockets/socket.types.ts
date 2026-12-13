export interface SocketAck<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

export type SocketAckCallback<T = unknown> = (response: SocketAck<T>) => void;

export interface SendMessagePayload {
  toUserId: string;
  content: string;
}

export interface EditMessagePayload {
  messageId: string;
  content: string;
}

export interface DeleteMessagePayload {
  messageId: string;
}

export interface ReadMessagePayload {
  messageId: string;
}

export interface ConversationReadPayload {
  userId: string;
}

export interface TypingPayload {
  toUserId: string;
}

export interface PresenceRequest {
  userIds: string[];
}

export interface SocketMessagePayload {
  id?: string;
  messageId?: string;
  conversationId: string;
  fromUserId?: string;
  toUserId?: string;
  senderId?: string;
  userId?: string;
  content?: string;
  message?: string;
  text?: string;
  isRead?: boolean;
  readAt?: string | null;
  isEdited?: boolean;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export type NewSocketMessage =
  SocketMessagePayload | { message: SocketMessagePayload };

export interface MessageDeletedPayload {
  messageId: string;
  conversationId: string;
  toUserId: string;
}

export interface MessageReadReceipt {
  messageId: string;
  conversationId: string;
  readBy: string;
  readAt: string;
}

export interface ConversationReadReceipt {
  conversationId: string;
  markedCount: number;
  readBy: string;
  readAt: string;
}

export interface TypingEvent {
  fromUserId: string;
  isTyping: boolean;
}

export interface PresenceEvent {
  userId: string;
  isOnline: boolean;
  lastSeenAt?: string | null;
}

export interface SocketErrorEvent {
  event: string;
  message: string;
}

export interface ClientToServerEvents {
  "message:send": (
    payload: SendMessagePayload,
    ack: SocketAckCallback<SocketMessagePayload>,
  ) => void;
  "message:edit": (
    payload: EditMessagePayload,
    ack: SocketAckCallback<SocketMessagePayload>,
  ) => void;
  "message:delete": (
    payload: DeleteMessagePayload,
    ack: SocketAckCallback<MessageDeletedPayload>,
  ) => void;
  "message:read": (
    payload: ReadMessagePayload,
    ack: SocketAckCallback<SocketMessagePayload>,
  ) => void;
  "conversation:read": (
    payload: ConversationReadPayload,
    ack: SocketAckCallback<{ conversationId: string; markedCount: number }>,
  ) => void;
  "typing:start": (
    payload: TypingPayload,
    ack: SocketAckCallback<null>,
  ) => void;
  "typing:stop": (payload: TypingPayload, ack: SocketAckCallback<null>) => void;
  "presence:get": (
    payload: PresenceRequest,
    ack: SocketAckCallback<PresenceEvent[]>,
  ) => void;
}

export interface ServerToClientEvents {
  "message:new": (payload: NewSocketMessage) => void;
  "message:edited": (payload: NewSocketMessage) => void;
  "message:deleted": (payload: MessageDeletedPayload) => void;
  "message:read-receipt": (payload: MessageReadReceipt) => void;
  "conversation:read-receipt": (payload: ConversationReadReceipt) => void;
  typing: (payload: TypingEvent) => void;
  "presence:update": (payload: PresenceEvent) => void;
  "notification:new": (payload: Record<string, unknown>) => void;
  "interest:update": (payload: Record<string, unknown>) => void;
  error: (payload: SocketErrorEvent) => void;
}
