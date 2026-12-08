/** Credentials and helpers for the in-memory demo backend. */

/** OTP shown in the demo badge on the verify screen (see .env.example). */
export const MOCK_OTP = '123456';

export const MOCK_USER_ID = 'demo-otp-user';
export const MOCK_RESEND_SECONDS = 60;

/** Small delay so loading states are visible in demo mode. */
export const mockDelay = (ms = 400): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));
