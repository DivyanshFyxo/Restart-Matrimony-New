
import { useEffect } from 'react';

import {
    sendLoginOtp,
    verifyLoginOtp,
    signUp as signUpApi,
    logout as logoutApi,
    sendMobileVerificationOtp,
    verifyMobile as verifyMobileApi,
} from '../api/auth.api';

import type {
    AuthResponseData,
    LogoutRequest,
    SendLoginOtpRequest,
    SignUpRequest,
    VerifyLoginOtpRequest,
    VerifyMobileRequest,
} from '../api/auth.type';

import { authStore, useAuthStore } from '../store/auth.store';

import { tokenManager } from '../../../api/client/tokenManager';

export const useAuth = () => {
    const { session, isHydrated } = useAuthStore();

    useEffect(() => {
        void authStore.initialize();
    }, []);

    /**
     * Save the authentication response.
     * The API response's data property contains the token payload.
     */
    const applyAuthSession = async (
        responseData: AuthResponseData,
    ): Promise<void> => {
        if (
            !responseData?.accessToken ||
            !responseData?.refreshToken
        ) {
            throw new Error('The server did not return valid authentication tokens.');
        }

        await authStore.setSession(responseData);
    };

    /**
     * Send login OTP.
     */
    const sendOtp = async (payload: SendLoginOtpRequest) => {
        return sendLoginOtp(payload);
    };

    /**
     * Verify login OTP and establish a session.
     */
    const verifyOtp = async (payload: VerifyLoginOtpRequest) => {
        const response = await verifyLoginOtp(payload);

        await applyAuthSession(response.data);

        return response;
    };

    /**
     * Register a new account. Returns userId + phone — no tokens.
     * Tokens are issued after mobile verification via verifyMobile().
     */
    const signUp = async (payload: SignUpRequest) => {
        return signUpApi(payload);
    };

    /**
     * Send mobile OTP (public, no token needed).
     */
    const sendMobileOtp = async () => {
        return sendMobileVerificationOtp();
    };

    /**
     * Verify the user's mobile number and establish a session.
     * This endpoint is now public and returns JWT tokens.
     */
    const verifyMobile = async (payload: VerifyMobileRequest) => {
        const response = await verifyMobileApi(payload);

        await applyAuthSession(response.data);

        return response;
    };

    /**
     * Logout from the backend and always clear the local session.
     */
    const logout = async (): Promise<void> => {
        try {
            const refreshToken = await tokenManager.getRefreshToken();

            if (refreshToken) {
                const payload: LogoutRequest = { refreshToken };

                await logoutApi(payload);
            }
        } finally {
            await authStore.clearSession();
        }
    };

    return {
        user: session.user,
        accessToken: session.accessToken,
        isAuthenticated: session.isAuthenticated,
        isLoading: !isHydrated,

        sendOtp,
        verifyOtp,
        signUp,
        sendMobileOtp,
        verifyMobile,
        logout,
    };
};
