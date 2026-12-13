import { extractApiData } from "@/api/client/apiResponse";
import { apiClient } from "@/api/client/client";
import { API_ENDPOINTS } from "@/api/client/endpoints";

export type InteractionType = "VIEW" | "LIKE" | "INTEREST" | "CHAT" | string;
export type LogInteractionPayload = {
  targetUserId: string;
  interactionType: InteractionType;
  metadata?: Record<string, unknown>;
};

export const interactionsApi = {
  async log(payload: LogInteractionPayload) {
    const { data } = await apiClient.post(
      API_ENDPOINTS.INTERACTIONS.BASE,
      payload,
    );
    return extractApiData(data);
  },
  async list(
    params: {
      interactionType?: InteractionType;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const { data } = await apiClient.get(API_ENDPOINTS.INTERACTIONS.BASE, {
      params,
    });
    return extractApiData(data);
  },
  async stats() {
    const { data } = await apiClient.get(API_ENDPOINTS.INTERACTIONS.STATS);
    return extractApiData(data);
  },
  async timeline(limit = 100) {
    const { data } = await apiClient.get(API_ENDPOINTS.INTERACTIONS.TIMELINE, {
      params: { limit },
    });
    return extractApiData(data);
  },
  async mutual(userId: string) {
    const { data } = await apiClient.get(
      API_ENDPOINTS.INTERACTIONS.MUTUAL_BY_ID(userId),
    );
    return extractApiData(data);
  },
  async remove(interactionId: string) {
    await apiClient.delete(API_ENDPOINTS.INTERACTIONS.BY_ID(interactionId));
  },
};
