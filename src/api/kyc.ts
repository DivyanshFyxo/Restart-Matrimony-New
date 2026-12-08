import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';

export type KycSubmission = {
  kycType: string;
  documents: { type: string; mediaId: string }[];
  metadata?: Record<string, unknown>;
};

export const kycApi = {
  async submit(payload: KycSubmission) {
    const { data } = await apiClient.post(API_ENDPOINTS.KYC, payload);
    return extractApiData(data);
  },
  async list() {
    const { data } = await apiClient.get(API_ENDPOINTS.KYC);
    return extractApiData(data);
  },
  async verifyPan(pan: string) {
    const { data } = await apiClient.post(API_ENDPOINTS.KYC_VERIFY_PAN, { pan });
    return extractApiData(data);
  },
};
