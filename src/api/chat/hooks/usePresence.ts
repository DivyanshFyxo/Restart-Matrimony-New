import { useEffect, useMemo } from 'react';

import { SOCKET_EVENTS } from '@/services/sockets/socket.events';
import { useSocketEvents } from '@/services/sockets/useSocketEvents';

import { useChatStore } from '../store/chat.store';

export function usePresence(userId: string) {
  const { isConnected, sendEvent, listenEvent } = useSocketEvents();
  const presence = useChatStore((state) => state.presenceByUser[userId]);
  const setPresence = useChatStore((state) => state.setPresence);

  useEffect(() => {
    if (!userId || !isConnected) return;
    void sendEvent(SOCKET_EVENTS.PRESENCE_GET, { userIds: [userId] })
      .then((ack) => {
        if (!Array.isArray(ack.data)) return;
        ack.data.forEach((item) =>
          setPresence(item.userId, {
            isOnline: item.isOnline,
            lastSeenAt: item.lastSeenAt,
          }),
        );
      })
      .catch(() => undefined);
  }, [isConnected, sendEvent, setPresence, userId]);

  useEffect(() => {
    if (!userId) return;
    const cleanup = listenEvent(SOCKET_EVENTS.PRESENCE_UPDATE, (event) => {
      if (String(event.userId) !== userId) return;
      setPresence(userId, { isOnline: event.isOnline, lastSeenAt: event.lastSeenAt });
    });
    return cleanup;
  }, [listenEvent, setPresence, userId]);

  return presence;
}

/** Request presence for the visible conversation list in one socket event. */
export function useConversationPresence(userIds: string[]) {
  const { isConnected, sendEvent, listenEvent } = useSocketEvents();
  const setPresence = useChatStore((state) => state.setPresence);
  const presenceByUser = useChatStore((state) => state.presenceByUser);
  const requestKey = userIds.filter(Boolean).join(",");
  const requestedIds = useMemo(
    () => [...new Set(requestKey.split(",").filter(Boolean))].slice(0, 100),
    [requestKey],
  );

  useEffect(() => {
    if (!requestKey || !isConnected) return;
    void sendEvent(SOCKET_EVENTS.PRESENCE_GET, { userIds: requestedIds })
      .then((ack) => {
        if (!Array.isArray(ack.data)) return;
        ack.data.forEach((item) =>
          setPresence(item.userId, {
            isOnline: item.isOnline,
            lastSeenAt: item.lastSeenAt,
          }),
        );
      })
      .catch(() => undefined);
  }, [isConnected, requestKey, requestedIds, sendEvent, setPresence]);

  useEffect(() =>
    listenEvent(SOCKET_EVENTS.PRESENCE_UPDATE, (event) => {
      if (!requestedIds.includes(event.userId)) return;
      setPresence(event.userId, {
        isOnline: event.isOnline,
        lastSeenAt: event.lastSeenAt,
      });
    }),
  [listenEvent, requestKey, requestedIds, setPresence]);

  return presenceByUser;
}
