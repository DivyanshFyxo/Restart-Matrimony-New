import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';

export type InterestStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn';

export interface Interest {
    id: string;
    senderId?: string;
    receiverId?: string;
    status: InterestStatus;
    message?: string;
    createdAt?: string;
    sender?: {
        id: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        profilePhoto?: string;
        age?: number;
        city?: string;
    };
    receiver?: {
        id: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        profilePhoto?: string;
        age?: number;
        city?: string;
    };
    [key: string]: unknown;
}

export interface SendInterestPayload {
    toUserId: string;
    message?: string;
}

export interface RespondInterestPayload {
    action: 'accept' | 'decline';
}

export const interestsApi = {
    async sendInterest(payload: SendInterestPayload): Promise<Interest> {
        const response = await apiClient.post<unknown>(API_ENDPOINTS.INTERESTS.BASE, payload);
        return extractApiData(response.data) as Interest;
    },

    async getSentInterests(params: { status?: InterestStatus; page?: number; limit?: number } = {}): Promise<Interest[]> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERESTS.SENT, { params: { ...params, status: params.status?.toUpperCase() } });
        const data = extractApiData(response.data) as { items?: Interest[] } | Interest[];
        return Array.isArray(data) ? data : (data?.items ?? []);
    },

    async getReceivedInterests(params: { status?: InterestStatus; page?: number; limit?: number } = {}): Promise<Interest[]> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERESTS.RECEIVED, { params: { ...params, status: params.status?.toUpperCase() } });
        const data = extractApiData(response.data) as { items?: Interest[] } | Interest[];
        return Array.isArray(data) ? data : (data?.items ?? []);
    },

    async getInterestStatus(id: string): Promise<Interest> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERESTS.BY_ID(id));
        return extractApiData(response.data) as Interest;
    },

    async respondToInterest(id: string, payload: RespondInterestPayload): Promise<Interest> {
        const response = await apiClient.patch<unknown>(
            API_ENDPOINTS.INTERESTS.RESPOND_BY_ID(id),
            { action: payload.action.toUpperCase() },
        );
        return extractApiData(response.data) as Interest;
    },

    async withdrawInterest(id: string): Promise<void> {
        await apiClient.patch(API_ENDPOINTS.INTERESTS.WITHDRAW_BY_ID(id));
    },
};
