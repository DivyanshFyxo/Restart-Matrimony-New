import { extractApiData } from "@/api/client/apiResponse";
import { apiClient } from "@/api/client/client";
import { API_ENDPOINTS } from "@/api/client/endpoints";
import type { Place } from "@/utils/place";

export type LikeStatus = "pending" | "accepted" | "rejected" | "withdrawn";

export interface Like {
  id: string;
  likerId?: string;
  likedId?: string;
  status?: LikeStatus;
  isMutual?: boolean;
  createdAt?: string;
  liker?: {
    id: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    profilePhoto?: string;
    age?: number;
    city?: Place | null;
  };
  liked?: {
    id: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    profilePhoto?: string;
    age?: number;
    city?: Place | null;
  };
  [key: string]: unknown;
}

export const likesApi = {
  async likeProfile(profileId: string): Promise<Like> {
    const response = await apiClient.post<unknown>(API_ENDPOINTS.LIKES.BASE, {
      userId: profileId,
    });
    return extractApiData(response.data) as Like;
  },

  async unlikeProfile(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.LIKES.UNLIKE_BY_ID(id));
  },

  async getSentLikes(
    params: { status?: LikeStatus | LikeStatus[]; page?: number; limit?: number } = { page: 1, limit: 20 },
  ): Promise<Like[]> {
    const statusParam = Array.isArray(params.status) 
      ? params.status.map(s => s.toUpperCase()).join(',')
      : params.status?.toUpperCase();
    const response = await apiClient.get<unknown>(API_ENDPOINTS.LIKES.SENT, {
      params: { ...params, status: statusParam },
    });
    const data = extractApiData(response.data) as { items?: Like[] } | Like[];
    return Array.isArray(data) ? data : (data?.items ?? []);
  },

  async getReceivedLikes(
    params: { status?: LikeStatus | LikeStatus[]; page?: number; limit?: number } = { page: 1, limit: 20 },
  ): Promise<Like[]> {
    const statusParam = Array.isArray(params.status) 
      ? params.status.map(s => s.toUpperCase()).join(',')
      : params.status?.toUpperCase();
    const response = await apiClient.get<unknown>(API_ENDPOINTS.LIKES.RECEIVED, {
      params: { ...params, status: statusParam },
    });
    const data = extractApiData(response.data) as { items?: Like[] } | Like[];
    return Array.isArray(data) ? data : (data?.items ?? []);
  },

  async getLikeStatus(id: string): Promise<Like> {
    const response = await apiClient.get<unknown>(
      API_ENDPOINTS.LIKES.BY_ID(id),
    );
    return extractApiData(response.data) as Like;
  },
};
