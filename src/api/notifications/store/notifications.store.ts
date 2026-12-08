import { create } from 'zustand';

import type { Notification, NotificationsResponse } from '../api/notifications.type';

type NotificationsState = {
  items: Notification[];
  total: number;
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  setNotifications: (response: NotificationsResponse) => void;
  setUnreadCount: (count: number) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
};

export const useNotificationsStore = create<NotificationsState>((set) => ({
  items: [],
  total: 0,
  unreadCount: 0,
  isLoading: false,
  error: null,
  setNotifications: ({ items, total, unreadCount }) => set((state) => ({
    items,
    total: total ?? items.length,
    unreadCount: unreadCount ?? items.filter((item) => !item.isRead).length,
    error: null,
    isLoading: state.isLoading,
  })),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  markRead: (id) => set((state) => {
    const target = state.items.find((item) => item.id === id);
    if (!target || target.isRead) return state;
    return {
      items: state.items.map((item) => item.id === id ? { ...item, isRead: true } : item),
      unreadCount: Math.max(0, state.unreadCount - 1),
    };
  }),
  markAllRead: () => set((state) => ({
    items: state.items.map((item) => ({ ...item, isRead: true })),
    unreadCount: 0,
  })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clear: () => set({ items: [], total: 0, unreadCount: 0, isLoading: false, error: null }),
}));
