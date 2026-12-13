import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/store/authStore';

import { registerSocketListeners } from './socket.listeners';
import { connectSocket, disconnectSocket, getSocket } from './socket.service';

/** Owns the single app socket and binds its lifetime to the authenticated session. */
export function SocketConnectionManager() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((state) => state.session.isAuthenticated);
  const accessToken = useAuthStore((state) => state.session.accessToken);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket(accessToken);
    const removeAppListeners = registerSocketListeners(queryClient);

    return () => {
      removeAppListeners();
      if (getSocket() === socket) disconnectSocket();
    };
  }, [accessToken, isAuthenticated, queryClient]);

  return null;
}
