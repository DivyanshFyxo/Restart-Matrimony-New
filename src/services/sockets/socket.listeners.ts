import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/hooks/queries/queryKeys";

import { SOCKET_EVENTS } from "./socket.events";
import { getSocket, subscribeSocketConnection } from "./socket.service";
import type { ServerToClientEvents } from "./socket.types";

/** Subscribe to a server event and return a cleanup function for React effects. */
export function onSocketEvent<K extends keyof ServerToClientEvents>(
  event: K,
  listener: ServerToClientEvents[K],
): () => void {
  let attachedSocket = getSocket();
  attachedSocket?.on(event, listener as never);

  const attachAfterConnect = () => {
    const nextSocket = getSocket();
    if (!nextSocket || nextSocket === attachedSocket) return;
    attachedSocket?.off(event, listener as never);
    attachedSocket = nextSocket;
    attachedSocket.on(event, listener as never);
  };
  const stopWatchingConnection = subscribeSocketConnection(attachAfterConnect);

  return () => {
    stopWatchingConnection();
    attachedSocket?.off(event, listener as never);
  };
}

/** Keep shared server data fresh while the app is connected. */
export function registerSocketListeners(queryClient: QueryClient): () => void {
  const socket = getSocket();
  if (!socket) return () => undefined;

  const onMessage = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.chat.all });
  };
  const onNotification = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.notifications.all,
    });
  };
  const onInterest = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.interests.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.matches.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.home.all });
  };

  socket.on(SOCKET_EVENTS.MESSAGE_NEW, onMessage);
  socket.on(SOCKET_EVENTS.MESSAGE_EDITED, onMessage);
  socket.on(SOCKET_EVENTS.MESSAGE_DELETED, onMessage);
  socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, onNotification);
  socket.on(SOCKET_EVENTS.INTEREST_UPDATE, onInterest);


  return () => {
    socket.off(SOCKET_EVENTS.MESSAGE_NEW, onMessage);
    socket.off(SOCKET_EVENTS.MESSAGE_EDITED, onMessage);
    socket.off(SOCKET_EVENTS.MESSAGE_DELETED, onMessage);
    socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, onNotification);
    socket.off(SOCKET_EVENTS.INTEREST_UPDATE, onInterest);
  };
}
