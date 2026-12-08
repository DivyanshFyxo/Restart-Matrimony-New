import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';

export interface Like {
    id: string;
    likerId?: string;
    likedId?: string;
    isMutual?: boolean;
    createdAt?: string;
    liker?: {
        id: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        profilePhoto?: string;
        age?: number;
        city?: string;
    };
    liked?: {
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

export const likesApi = {
    async likeProfile(profileId: string): Promise<Like> {
        const response = await apiClient.post<unknown>(API_ENDPOINTS.LIKES.BASE, { userId: profileId });
        return extractApiData(response.data) as Like;
    },

    async unlikeProfile(id: string): Promise<void> {
        await apiClient.delete(API_ENDPOINTS.LIKES.UNLIKE_BY_ID(id));
    },

    async getSentLikes(params: { page?: number; limit?: number } = { page: 1, limit: 20 }): Promise<Like[]> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.LIKES.SENT, { params });
        const data = extractApiData(response.data) as { items?: Like[] } | Like[];
        return Array.isArray(data) ? data : (data?.items ?? []);
    },

    async getReceivedLikes(params: { page?: number; limit?: number } = { page: 1, limit: 20 }): Promise<Like[]> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.LIKES.RECEIVED, { params });
        const data = extractApiData(response.data) as { items?: Like[] } | Like[];
        return Array.isArray(data) ? data : (data?.items ?? []);
    },

    async getLikeStatus(id: string): Promise<Like> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.LIKES.BY_ID(id));
        return extractApiData(response.data) as Like;
    },
};
