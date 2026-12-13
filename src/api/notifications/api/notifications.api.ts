import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import type { Notification, NotificationsParams, NotificationsResponse, RegisterDeviceToken, UpdateNotificationPreferences } from './notifications.type';

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function normalizeNotification(value: unknown): Notification | null {
    const raw = asRecord(value);
    const id = raw.id ?? raw._id;
    if (id === undefined || id === null) return null;
    const status = typeof raw.status === 'string' ? raw.status : undefined;
    return {
        id: String(id),
        type: typeof raw.type === 'string' ? raw.type.toLowerCase() : 'system',
        title: typeof raw.title === 'string' ? raw.title : 'Update',
        body: typeof raw.body === 'string' ? raw.body : typeof raw.message === 'string' ? raw.message : '',
        isRead: raw.isRead === true || raw.read === true || status?.toUpperCase() === 'READ' || Boolean(raw.readAt),
        ...(status ? { status } : {}),
        ...(typeof raw.readAt === 'string' || raw.readAt === null ? { readAt: raw.readAt } : {}),
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
        ...(raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
            ? { data: raw.data as Record<string, unknown> }
            : {}),
    };
}

export const notificationsApi = {
    async getNotifications(params: NotificationsParams = {}): Promise<NotificationsResponse> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.NOTIFICATIONS.BASE, { params: { page: 1, limit: 20, unreadOnly: false, ...params } });
        const value = extractApiData<unknown>(response.data);
        const data = asRecord(value);
        const pagination = asRecord(data.pagination);
        const rawItems = Array.isArray(value) ? value : Array.isArray(data.items) ? data.items : [];
        const items = rawItems.map(normalizeNotification).filter((item): item is Notification => item !== null);
        const total = typeof data.total === 'number' ? data.total : typeof pagination.total === 'number' ? pagination.total : items.length;
        return {
            items,
            total,
            ...(typeof data.unreadCount === 'number' ? { unreadCount: data.unreadCount } : {}),
            ...(Object.keys(pagination).length ? {
                pagination: {
                    ...(typeof pagination.page === 'number' ? { page: pagination.page } : {}),
                    ...(typeof pagination.limit === 'number' ? { limit: pagination.limit } : {}),
                    ...(typeof pagination.total === 'number' ? { total: pagination.total } : {}),
                    ...(typeof pagination.totalPages === 'number' ? { totalPages: pagination.totalPages } : {}),
                },
            } : {}),
        };
    },

    async getUnreadCount(): Promise<number> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
        const value = extractApiData<unknown>(response.data);
        if (typeof value === 'number') return value;
        const data = asRecord(value);
        return typeof data.count === 'number' ? data.count : typeof data.unreadCount === 'number' ? data.unreadCount : 0;
    },

    async markAsRead(id: string): Promise<void> {
        await apiClient.patch(API_ENDPOINTS.NOTIFICATIONS.MARK_READ_BY_ID(id));
    },

    async markAllAsRead(): Promise<void> {
        await apiClient.patch(API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
    },

    async getPreferences() {
        const { data } = await apiClient.get(API_ENDPOINTS.NOTIFICATIONS.PREFERENCES);
        return extractApiData(data);
    },

    async updatePreferences(payload: UpdateNotificationPreferences) {
        const { data } = await apiClient.put(API_ENDPOINTS.NOTIFICATIONS.PREFERENCES, payload);
        return extractApiData(data);
    },

    async registerDeviceToken(payload: RegisterDeviceToken) {
        const { data } = await apiClient.post(API_ENDPOINTS.NOTIFICATIONS.DEVICE_TOKENS, payload);
        return extractApiData(data);
    },

    async getDeviceTokens() {
        const { data } = await apiClient.get(API_ENDPOINTS.NOTIFICATIONS.DEVICE_TOKENS);
        return extractApiData(data);
    },

    async removeDeviceToken(token: string) {
        await apiClient.delete(API_ENDPOINTS.NOTIFICATIONS.DEVICE_TOKEN(encodeURIComponent(token)));
    },

    async removeAllDeviceTokens() {
        await apiClient.delete(API_ENDPOINTS.NOTIFICATIONS.DEVICE_TOKENS);
    },
};
