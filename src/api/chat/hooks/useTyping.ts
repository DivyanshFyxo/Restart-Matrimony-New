import { useCallback, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { SOCKET_EVENTS } from '@/services/sockets/socket.events';
import { useSocketEvents } from '@/services/sockets/useSocketEvents';

import { useChatStore } from '../store/chat.store';

const TYPING_TIMEOUT_MS = 1600;
const REMOTE_TYPING_TIMEOUT_MS = 3500;
const EMPTY_TYPING_USERS: string[] = [];

export function useTyping(conversationId: string, recipientUserId = conversationId) {
  const { sendEvent, listenEvent } = useSocketEvents();
  const userId = useAuthStore((state) => state.user?.id ?? '');
  // Keep the empty fallback stable: Zustand's useSyncExternalStore compares
  // selector snapshots by identity and a fresh [] can cause an infinite render.
  const typingUsers = useChatStore((state) => state.typingByConversation[conversationId] ?? EMPTY_TYPING_USERS);
  const setTyping = useChatStore((state) => state.setTyping);
  const activeRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTyping = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
    if (!activeRef.current) return;
    activeRef.current = false;
    try {
      void sendEvent(SOCKET_EVENTS.TYPING_STOP, { toUserId: recipientUserId }).catch(() => undefined);
    } catch {
      // Typing is transient; there is no need to queue it while offline.
    }
  }, [recipientUserId, sendEvent]);

  const startTyping = useCallback(() => {
    if (!conversationId || !recipientUserId) return;
    if (!activeRef.current) {
      try {
        void sendEvent(SOCKET_EVENTS.TYPING_START, { toUserId: recipientUserId }).catch(() => undefined);
        activeRef.current = true;
      } catch {
        return;
      }
    }
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(stopTyping, TYPING_TIMEOUT_MS);
  }, [conversationId, recipientUserId, sendEvent, stopTyping]);

  useEffect(() => {
    const cleanup = listenEvent(SOCKET_EVENTS.TYPING, (event) => {
      if (!event.fromUserId || String(event.fromUserId) === String(userId)) return;
      setTyping(conversationId, String(event.fromUserId), event.isTyping);
      if (remoteTimeoutRef.current) clearTimeout(remoteTimeoutRef.current);
      remoteTimeoutRef.current = null;
      if (event.isTyping) {
        remoteTimeoutRef.current = setTimeout(() => {
          setTyping(conversationId, String(event.fromUserId), false);
          remoteTimeoutRef.current = null;
        }, REMOTE_TYPING_TIMEOUT_MS);
      }
    });
    return () => {
      cleanup();
      stopTyping();
      if (remoteTimeoutRef.current) clearTimeout(remoteTimeoutRef.current);
      remoteTimeoutRef.current = null;
    };
  }, [conversationId, listenEvent, setTyping, stopTyping, userId]);

  return { isOtherTyping: typingUsers.some((id) => id !== String(userId)), startTyping, stopTyping };
}
