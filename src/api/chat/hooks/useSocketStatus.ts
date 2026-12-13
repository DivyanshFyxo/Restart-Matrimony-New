import { useSyncExternalStore } from 'react';

import {
  getSocketConnectionSnapshot,
  subscribeSocketConnection,
} from '@/services/sockets/socket.service';

export function useSocketStatus() {
  return useSyncExternalStore(
    subscribeSocketConnection,
    getSocketConnectionSnapshot,
    getSocketConnectionSnapshot,
  );
}
