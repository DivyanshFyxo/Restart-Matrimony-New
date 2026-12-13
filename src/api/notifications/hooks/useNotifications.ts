import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notificationsApi } from '../api/notifications.api';
import type { Notification, NotificationsParams, NotificationsResponse } from '../api/notifications.type';
import { useAuthStore } from '@/store/authStore';
import { useNotificationsStore } from '../store/notifications.store';

import { queryKeys } from '@/hooks/queries/queryKeys';

export function useNotifications(params: NotificationsParams = {}) {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  const setNotifications = useNotificationsStore((state) => state.setNotifications);
  const setLoading = useNotificationsStore((state) => state.setLoading);
  const setError = useNotificationsStore((state) => state.setError);
  return useQuery({
    queryKey: [...queryKeys.notifications.list(params.page ?? 1, params.limit ?? 20, params.unreadOnly ?? false), userId],
    queryFn: async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await notificationsApi.getNotifications(params);
        if (useAuthStore.getState().user?.id === userId) setNotifications(response);
        return response;
      } catch (error) {
        if (useAuthStore.getState().user?.id === userId) {
          setError(error instanceof Error ? error.message : 'Could not load notifications');
        }
        throw error;
      } finally {
        if (useAuthStore.getState().user?.id === userId) setLoading(false);
      }
    },
    staleTime: 30_000,
  });
}

export function useNotificationUnreadCount() {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  const setUnreadCount = useNotificationsStore((state) => state.setUnreadCount);
  return useQuery({
    queryKey: [...queryKeys.notifications.unreadCount(), userId],
    queryFn: async () => {
      const count = await notificationsApi.getUnreadCount();
      if (useAuthStore.getState().user?.id === userId) setUnreadCount(count);
      return count;
    },
    staleTime: 30_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const markRead = useNotificationsStore((state) => state.markRead);
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  return useMutation<void, Error, string, {
    lists: [readonly unknown[], NotificationsResponse | undefined][];
    count: number | undefined;
    store: { items: Notification[]; total: number; unreadCount: number };
  }>({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.all });
      const lists = queryClient.getQueriesData<NotificationsResponse>({ queryKey: [...queryKeys.notifications.all, 'list'] });
      const countKey = [...queryKeys.notifications.unreadCount(), userId] as const;
      const count = queryClient.getQueryData<number>(countKey);
      const store = useNotificationsStore.getState();
      const target = store.items.find((item) => item.id === id);
      const wasUnread = Boolean(target && !target.isRead);

      for (const [key, response] of lists) {
        if (!response?.items) continue;
        const item = response.items.find((notification) => notification.id === id);
        if (!item || item.isRead) continue;
        queryClient.setQueryData<NotificationsResponse>(key, {
          ...response,
          items: response.items.map((notification) => notification.id === id ? { ...notification, isRead: true, status: 'READ' } : notification),
          ...(typeof response.unreadCount === 'number' ? { unreadCount: Math.max(0, response.unreadCount - 1) } : {}),
        });
      }
      if (wasUnread) {
        if (typeof count === 'number') queryClient.setQueryData(countKey, Math.max(0, count - 1));
        markRead(id);
      }

      return { lists, count, store: { items: store.items, total: store.total, unreadCount: store.unreadCount } };
    },
    onError: (_error, _id, context) => {
      if (!context) return;
      for (const [key, response] of context.lists) queryClient.setQueryData(key, response);
      const countKey = [...queryKeys.notifications.unreadCount(), userId] as const;
      queryClient.setQueryData(countKey, context.count);
      useNotificationsStore.getState().setNotifications({ ...context.store });
    },
    onSuccess: (_data, id) => {
      markRead(id);
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const markAllRead = useNotificationsStore((state) => state.markAllRead);
  return useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    onSuccess: () => {
      markAllRead();
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useNotificationPreferences() {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  return useQuery({
    queryKey: [...queryKeys.notifications.all, 'preferences', userId],
    queryFn: () => notificationsApi.getPreferences(),
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { notificationsEnabled: boolean; preferences: Record<string, boolean> }) =>
      notificationsApi.updatePreferences(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.notifications.all, 'preferences'] });
    },
  });
}

export function useNotificationDeviceTokens() {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  return useQuery({
    queryKey: [...queryKeys.notifications.all, 'device-tokens', userId],
    queryFn: () => notificationsApi.getDeviceTokens(),
  });
}

export function useRegisterNotificationDeviceToken() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof notificationsApi.registerDeviceToken>[0]) =>
      notificationsApi.registerDeviceToken(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.notifications.all, 'device-tokens'] });
    },
  });
}

export function useRemoveNotificationDeviceToken() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => notificationsApi.removeDeviceToken(token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.notifications.all, 'device-tokens'] });
    },
  });
}

export function useRemoveAllNotificationDeviceTokens() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.removeAllDeviceTokens(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [...queryKeys.notifications.all, 'device-tokens'] });
    },
  });
}
