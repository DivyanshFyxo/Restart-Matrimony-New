import { useCallback, useSyncExternalStore } from 'react';

import {
  emitSocketEvent,
  getSocketConnectionSnapshot,
  subscribeSocketConnection,
} from './socket.service';
import { onSocketEvent } from './socket.listeners';
import type { ClientToServerEvents, ServerToClientEvents } from './socket.types';

/**
 * Typed, reusable React hook for sending and listening to app socket events.
 * `listenEvent` returns an unsubscribe function; return it from a `useEffect`
 * so each screen or feature removes its listener when it unmounts.
 *
 * Example:
 * `useEffect(() => listenEvent(SOCKET_EVENTS.MESSAGE_NEW, onMessage), [listenEvent]);`
 * `sendEvent(SOCKET_EVENTS.MESSAGE_SEND, { toUserId, content });`
 */
export function useSocketEvents() {
  const isConnected = useSyncExternalStore(
    subscribeSocketConnection,
    getSocketConnectionSnapshot,
    getSocketConnectionSnapshot,
  );

  const sendEvent = useCallback(
    <K extends keyof ClientToServerEvents>(
      event: K,
      payload: Parameters<ClientToServerEvents[K]>[0],
    ) => emitSocketEvent(event, payload),
    [],
  );

  const listenEvent = useCallback(
    <K extends keyof ServerToClientEvents>(
      event: K,
      listener: ServerToClientEvents[K],
    ) => onSocketEvent(event, listener),
    [],
  );

  return { isConnected, sendEvent, listenEvent };
}
