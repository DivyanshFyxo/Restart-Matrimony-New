import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import { env } from '@/config/env';
import { toApiMobile } from '@/constants/countries';
import {
    loginResponseSchema,
    otpRequestResponseSchema,
    otpSentResponseSchema,
    verifyMobileResponseSchema,
    type LoginResponse,
    type OtpRequestResponse,
    type OtpSentResponse,
    type RegisterPayload,
    type RequestOtpPayload,
    type VerifyMobilePayload,
    type VerifyMobileResponse,
    type VerifyOtpPayload,
} from '@/schemas/auth';

import {
    MOCK_OTP,
    MOCK_RESEND_SECONDS,
    MOCK_USER_ID,
    mockDelay,
} from '@/api/mockAuth';

const mockOtpRequest = (): OtpRequestResponse => ({
    userId: MOCK_USER_ID,
    resendInSeconds: MOCK_RESEND_SECONDS,
});

/** Session entry points used by the auth screens via `useAuthFlow`. */
export const authApi = {
    async requestOtp({ phone }: RequestOtpPayload): Promise<OtpRequestResponse> {
        if (env.mockApi) {
            await mockDelay();
            return mockOtpRequest();
        }

        const response = await apiClient.post<unknown>(API_ENDPOINTS.AUTH.SEND_OTP, {
            // The backend expects a national number (e.g. 10 digits), not E.164.
            mobile: toApiMobile(phone),
        });
        return otpRequestResponseSchema.parse(extractApiData(response.data));
    },

    async register({ phone, ...payload }: RegisterPayload): Promise<OtpRequestResponse> {
        if (env.mockApi) {
            await mockDelay();
            return mockOtpRequest();
        }

        const response = await apiClient.post<unknown>(API_ENDPOINTS.AUTH.SIGN_UP, {
            ...payload,
            mobile: toApiMobile(phone),
        });
        return otpRequestResponseSchema.parse(extractApiData(response.data));
    },

    /**
     * Signup OTP: the backend needs the national mobile number that was
     * registered in the sign-up step.
     */
    async sendMobileOtp(phone: string): Promise<OtpSentResponse> {
        if (env.mockApi) {
            await mockDelay();
            return { resendInSeconds: MOCK_RESEND_SECONDS };
        }

        const response = await apiClient.post<unknown>(API_ENDPOINTS.AUTH.SEND_MOBILE_OTP, {
            mobile: toApiMobile(phone),
        });
        return otpSentResponseSchema.parse(extractApiData(response.data));
    },

    /** Signup OTP verification. Returns the session tokens. */
    async verifyMobile({ phone, otp }: VerifyMobilePayload): Promise<VerifyMobileResponse> {
        if (env.mockApi) {
            await mockDelay();
            if (otp !== MOCK_OTP) throw new Error('That code is incorrect. Please try again.');
            return {
                accessToken: 'demo-access-token',
                refreshToken: 'demo-refresh-token',
                user: { id: 'demo-user', name: 'Demo User' },
            };
        }

        const response = await apiClient.post<unknown>(API_ENDPOINTS.AUTH.VERIFY_MOBILE, {
            mobile: toApiMobile(phone),
            otp,
        });
        return verifyMobileResponseSchema.parse(extractApiData(response.data));
    },

    async verifyOtp({ phone, code }: VerifyOtpPayload): Promise<LoginResponse> {
        if (env.mockApi) {
            await mockDelay();
            if (code !== MOCK_OTP) throw new Error('That code is incorrect. Please try again.');
            return {
                accessToken: 'demo-access-token',
                refreshToken: 'demo-refresh-token',
                user: { id: 'demo-user', name: 'Demo User', phone },
            };
        }

        const response = await apiClient.post<unknown>(API_ENDPOINTS.AUTH.VERIFY_OTP, {
            mobile: toApiMobile(phone),
            otp: code,
        });
        return loginResponseSchema.parse(extractApiData(response.data));
    },

    async logout(refreshToken: string): Promise<void> {
        await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken });
    },

    async sendEmailVerificationOtp(): Promise<unknown> {
        const { data } = await apiClient.post(API_ENDPOINTS.AUTH.EMAIL_SEND_OTP);
        return extractApiData(data);
    },

    async verifyEmail(otp: string): Promise<unknown> {
        const { data } = await apiClient.post(API_ENDPOINTS.AUTH.EMAIL_VERIFY, { otp });
        return extractApiData(data);
    },

    async createPassword(password: string): Promise<unknown> {
        const { data } = await apiClient.post(API_ENDPOINTS.PASSWORD.CREATE, { password });
        return extractApiData(data);
    },

    async changePassword(currentPassword: string, newPassword: string): Promise<unknown> {
        const { data } = await apiClient.patch(API_ENDPOINTS.PASSWORD.CHANGE, { currentPassword, newPassword });
        return extractApiData(data);
    },

    async requestPasswordReset(mobile: string): Promise<unknown> {
        const { data } = await apiClient.post(API_ENDPOINTS.PASSWORD.FORGOT, { mobile: toApiMobile(mobile) });
        return extractApiData(data);
    },

    async resetPassword(mobile: string, otp: string, newPassword: string): Promise<unknown> {
        const { data } = await apiClient.post(API_ENDPOINTS.PASSWORD.RESET, {
            mobile: toApiMobile(mobile), otp, newPassword,
        });
        return extractApiData(data);
    },
};
