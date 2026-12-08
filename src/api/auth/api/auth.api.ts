
import { API_ENDPOINTS } from '@/api/client/endpoints';
import { toApiMobile } from '@/constants/countries';
import { apiClient } from '../../../api/client/client';
import type { ApiResponse } from '../../../api/types/apiResponse.types';
import type {
    AuthResponseData,
    ChangePasswordRequest,
    CreatePasswordRequest,
    ForgotPasswordRequest,
    LogoutRequest,
    RefreshTokenRequest,
    ResetPasswordRequest,
    SendLoginOtpRequest,
    SignUpRequest,
    SignUpResponse,
    VerifyLoginOtpRequest,
    VerifyMobileRequest,
} from './auth.type';

// Send login OTP
export const sendLoginOtp = async (
    payload: SendLoginOtpRequest,
): Promise<ApiResponse<unknown>> => {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.AUTH.SEND_OTP,
        { ...payload, mobile: toApiMobile(payload.mobile) },
    );

    return data;
};

// Verify login OTP
export const verifyLoginOtp = async (
    payload: VerifyLoginOtpRequest,
): Promise<ApiResponse<AuthResponseData>> => {
    const { data } = await apiClient.post<ApiResponse<AuthResponseData>>(
        API_ENDPOINTS.AUTH.VERIFY_OTP,
        { ...payload, mobile: toApiMobile(payload.mobile) },
    );

    return data;
};

// Sign up — returns userId + phone, no tokens (verify mobile to get tokens)
export const signUp = async (
    payload: SignUpRequest,
): Promise<ApiResponse<SignUpResponse>> => {
    const { data } = await apiClient.post<ApiResponse<SignUpResponse>>(
        API_ENDPOINTS.AUTH.SIGN_UP,
        { ...payload, mobile: toApiMobile(payload.mobile) },
    );

    return data;
};

// Refresh tokens
export const refreshAuthToken = async (
    payload: RefreshTokenRequest,
): Promise<ApiResponse<AuthResponseData>> => {
    const { data } = await apiClient.post<ApiResponse<AuthResponseData>>(
        API_ENDPOINTS.AUTH.REFRESH,
        payload,
    );

    return data;
};

// Logout
export const logout = async (
    payload: LogoutRequest,
): Promise<ApiResponse<unknown>> => {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.AUTH.LOGOUT,
        payload,
    );

    return data;
};

// Send mobile verification OTP
export const sendMobileVerificationOtp = async (): Promise<
    ApiResponse<unknown>
> => {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.AUTH.SEND_MOBILE_OTP,
    );

    return data;
};

// Verify mobile — public endpoint, returns JWT tokens
export const verifyMobile = async (
    payload: VerifyMobileRequest,
): Promise<ApiResponse<AuthResponseData>> => {
    const { data } = await apiClient.post<ApiResponse<AuthResponseData>>(
        API_ENDPOINTS.AUTH.VERIFY_MOBILE,
        payload,
    );

    return data;
};

// ---- Password management (token required) -----------------------------------

export const createPassword = async (
    payload: CreatePasswordRequest,
): Promise<ApiResponse<unknown>> => {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PASSWORD.CREATE,
        payload,
    );
    return data;
};

export const changePassword = async (
    payload: ChangePasswordRequest,
): Promise<ApiResponse<unknown>> => {
    const { data } = await apiClient.patch<ApiResponse<unknown>>(
        API_ENDPOINTS.PASSWORD.CHANGE,
        payload,
    );
    return data;
};

export const forgotPassword = async (
    payload: ForgotPasswordRequest,
): Promise<ApiResponse<unknown>> => {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PASSWORD.FORGOT,
        payload,
    );
    return data;
};

export const resetPassword = async (
    payload: ResetPasswordRequest,
): Promise<ApiResponse<unknown>> => {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PASSWORD.RESET,
        payload,
    );
    return data;
};
