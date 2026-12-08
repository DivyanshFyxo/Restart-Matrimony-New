// src/features/auth/api/auth.type.ts

/**
 * Authentication request and response types.
 *
 * These types follow the Restart Backend API Postman collection.
 * Keep API-specific types in this feature folder.
 */

// -----------------------------------------------------------------------------
// COMMON
// -----------------------------------------------------------------------------

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface AuthUser {
    id: string | number;
    email?: string | null;
    mobile?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    name?: string | null;
    isVerified?: boolean;
    status?: string;
    [key: string]: unknown;
}

/**
 * Returned by successful OTP verification, sign-up, sign-in
 * and refresh-token operations.
 */
export interface AuthResponseData extends AuthTokens {
    user?: AuthUser;
}

// -----------------------------------------------------------------------------
// LOGIN OTP
// -----------------------------------------------------------------------------

export interface SendLoginOtpRequest {
    /** National mobile number (10 digits for India), not E.164. */
    mobile: string;
}

export interface VerifyLoginOtpRequest {
    /** Same national mobile number that was sent to the login OTP endpoint. */
    mobile: string;
    otp: string;
}

// -----------------------------------------------------------------------------
// SIGN UP
// -----------------------------------------------------------------------------

export type ProfileCreatedBy =
    | 'SELF'
    | 'FATHER'
    | 'MOTHER'
    | 'BROTHER'
    | 'SISTER'
    | 'SON'
    | 'DAUGHTER'
    | 'UNCLE'
    | 'AUNT'
    | 'COUSIN'
    | 'RELATIVE'
    | 'FRIEND'
    | 'OTHER';

export interface SignUpRequest {
    fullName: string;
    /** ISO date string: YYYY-MM-DD */
    dateOfBirth: string;
    mobile: string;
    profileCreatedBy: ProfileCreatedBy;
}

export interface SignUpResponse {
    userId: string;
    phone: string;
}

// -----------------------------------------------------------------------------
// PASSWORD MANAGEMENT (requires auth token, not used for login)
// -----------------------------------------------------------------------------

export interface CreatePasswordRequest {
    password: string;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
}

export interface ForgotPasswordRequest {
    mobile: string;
}

export interface ResetPasswordRequest {
    mobile: string;
    otp: string;
    newPassword: string;
}

// -----------------------------------------------------------------------------
// TOKEN REFRESH
// -----------------------------------------------------------------------------

export interface RefreshTokenRequest {
    refreshToken: string;
}

// -----------------------------------------------------------------------------
// LOGOUT
// -----------------------------------------------------------------------------

export interface LogoutRequest {
    refreshToken: string;
}

// -----------------------------------------------------------------------------
// MOBILE VERIFICATION
// -----------------------------------------------------------------------------

export interface VerifyMobileRequest {
    otp: string;
}

/**
 * The Postman collection does not define a request body
 * for the send-mobile-verification-OTP endpoint.
 * The API function will therefore send no body by default.
 */

// -----------------------------------------------------------------------------
// AUTH STATE
// -----------------------------------------------------------------------------

export interface AuthSession {
    user: AuthUser | null;
    accessToken: string | null;
    refreshToken: string | null;
    isAuthenticated: boolean;
}