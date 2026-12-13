import { io, type Socket } from "socket.io-client";

import { env } from "@/config/env";
import { tokenManager } from "@/api/client/tokenManager";
import { useAuthStore } from "@/store/authStore";
import { logSocketEvent } from "./socket.logger";

import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketAck,
} from "./socket.types";

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;
let activeToken: string | null = null;
let socketConnected = false;
const connectionListeners = new Set<() => void>();

function setConnectionState(connected: boolean): void {
  if (socketConnected === connected) return;
  socketConnected = connected;
  connectionListeners.forEach((listener) => listener());
}

export function subscribeSocketConnection(listener: () => void): () => void {
  connectionListeners.add(listener);
  return () => connectionListeners.delete(listener);
}

export function getSocketConnectionSnapshot(): boolean {
  return socketConnected;
}

function createSocketAuth(fallbackToken: string) {
  return (callback: (auth: { token: string }) => void) => {
    void tokenManager
      .getAccessToken()
      .then((token) => callback({ token: token ?? fallbackToken }))
      .catch(() => callback({ token: fallbackToken }));
  };
}

/** Create or reuse the authenticated app socket. */
export function connectSocket(token: string): AppSocket {
  const nextToken = token.trim();
  if (!nextToken)
    throw new Error("A valid access token is required to connect the socket.");

  if (!socket) {
    socket = io(env.apiUrl, {
      autoConnect: false,
      auth: createSocketAuth(nextToken),
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
    socket.onAny((event, ...args) => {
      const payload = args.length === 1 ? args[0] : args;
      logSocketEvent('INCOMING', String(event), payload);
    });
    socket.on('connect', () => {
      setConnectionState(true);
      logSocketEvent('CONNECTION', 'connect', { socketId: socket?.id });
    });
    socket.on('disconnect', (reason) => {
      setConnectionState(false);
      // `io client disconnect` means this app closed the socket on purpose
      // (sign-out, token change, app reload). It is expected, not a failure,
      // so it should not show up as a dropped connection in the logs.
      if (reason !== 'io client disconnect') {
        logSocketEvent('CONNECTION', 'disconnect', { reason });
      }
      if (reason === 'io server disconnect') {
        socket?.io.reconnection(false);
        void useAuthStore.getState().logout();
      }
    });
    socket.on('connect_error', (error) => logSocketEvent('CONNECTION', 'connect_error', { message: error.message }));
    activeToken = nextToken;
    socket.connect();
    return socket;
  }

  if (activeToken !== nextToken) {
    activeToken = nextToken;
    socket.auth = createSocketAuth(nextToken);
    if (socket.connected) {
      // Re-authenticate an existing connection after token rotation/account switch.
      socket.disconnect().connect();
    } else {
      socket.connect();
    }
    return socket;
  }

  if (!socket.connected && !socket.active) socket.connect();
  return socket;
}

export function getSocket(): AppSocket | null {
  return socket;
}

export function isSocketConnected(): boolean {
  return socket?.connected ?? false;
}

/** Emit only on a live connection so callers can report offline send failures. */
export function emitSocketEvent<K extends keyof ClientToServerEvents>(
  event: K,
  payload: Parameters<ClientToServerEvents[K]>[0],
): Promise<SocketAck<unknown>> {
  const activeSocket = socket;
  if (!activeSocket?.connected)
    throw new Error("You are offline. Reconnect and try again.");
  const request = logSocketEvent("OUTGOING", String(event), payload);
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      logSocketEvent(
        "ACK",
        String(event),
        { success: false, message: "Timed out waiting for the server acknowledgement." },
        { requestId: request.id, durationMs: Date.now() - request.startedAt },
      );
      reject(new Error("The server did not acknowledge this event."));
    }, 15_000);
    const acknowledge = (response: SocketAck<unknown>) => {
      clearTimeout(timeout);
      logSocketEvent("ACK", String(event), response, {
        requestId: request.id,
        durationMs: Date.now() - request.startedAt,
      });
      if (!response?.success) {
        reject(new Error(response?.message ?? "The socket event failed."));
        return;
      }
      resolve(response);
    };
    (activeSocket.emit as unknown as (
      eventName: string,
      eventPayload: unknown,
      callback: (response: SocketAck<unknown>) => void,
    ) => void)(String(event), payload, acknowledge);
  });
}

/**
 * Close the socket and drop listeners when the authenticated session ends.
 *
 * This is an intentional shutdown, so it is not logged as a disconnect. Only
 * unexpected drops (server disconnect, network loss, ping timeout) are logged
 * by the `disconnect` handler.
 */
export function disconnectSocket(): void {
  if (!socket) return;

  const closedSocket = socket;

  socket = null;
  activeToken = null;
  setConnectionState(false);

  // Detach first so `disconnect()` cannot re-enter the lifecycle handlers.
  closedSocket.removeAllListeners();
  closedSocket.disconnect();
}
