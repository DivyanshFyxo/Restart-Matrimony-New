import { extractApiData } from "@/api/client/apiResponse";
import { apiClient } from "@/api/client/client";
import { API_ENDPOINTS } from "@/api/client/endpoints";

export type KycDocument = {
  type: "front" | "back";
  mediaId: string;
};

export type KycSubmission = {
  kycType: "AADHAAR" | "PAN" | "PASSPORT" | "DRIVING_LICENSE";
  documents: KycDocument[];
  metadata?: {
    number?: string;
    [key: string]: unknown;
  };
};

export type KycStatus = {
  kycType: string;
  status: "pending" | "verified" | "rejected" | "in_progress";
  submittedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
};

export const kycApi = {
  async submitAadhaar(payload: {
    frontMediaId: string;
    backMediaId: string;
    number: string;
  }) {
    const { data } = await apiClient.post(API_ENDPOINTS.KYC, {
      kycType: "AADHAAR",
      documents: [
        { type: "front", mediaId: payload.frontMediaId },
        { type: "back", mediaId: payload.backMediaId },
      ],
      metadata: { number: payload.number },
    });
    return extractApiData(data);
  },
  async verifyPan(pan: string) {
    const { data } = await apiClient.post(API_ENDPOINTS.KYC_VERIFY_PAN, {
      pan,
    });
    return extractApiData(data);
  },
  async getStatus() {
    const { data } = await apiClient.get(API_ENDPOINTS.KYC);
    return extractApiData<KycStatus[]>(data);
  },
};
