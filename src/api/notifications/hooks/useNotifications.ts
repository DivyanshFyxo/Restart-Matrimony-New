import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notificationsApi } from '../api/notifications.api';
import type { NotificationsParams } from '../api/notifications.type';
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
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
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
