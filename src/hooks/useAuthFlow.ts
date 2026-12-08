import { useMutation } from '@tanstack/react-query';

import { authApi } from '@/api/auth';
import { toE164 } from '@/constants/countries';
import type {
  OtpPurpose,
  OtpRequestResponse,
  OtpSentResponse,
  PhoneLoginValues,
  SignupValues,
  User,
  VerifyOtpPayload,
} from '@/schemas/auth';
import { useAuthStore } from '@/store/authStore';
import { parseDob, toIsoDate } from '@/utils/date';

export type OtpRequestResult = OtpRequestResponse & { phone: string; purpose: OtpPurpose };

/** Login step 1: send an OTP to the entered number. */
export function useRequestLoginOtp() {
  return useMutation<OtpRequestResult, Error, PhoneLoginValues>({
    mutationFn: async ({ countryIso, phone }) => {
      const e164 = toE164(countryIso, phone);
      const res = await authApi.requestOtp({ phone: e164, purpose: 'login' });
      return { ...res, phone: e164, purpose: 'login' };
    },
  });
}

/** Signup step 1: create the pending profile and send an OTP. */
export function useRegister() {
  return useMutation<OtpRequestResult, Error, SignupValues>({
    mutationFn: async (values) => {
      const dob = parseDob(values.dob);
      if (!dob) throw new Error('Enter a valid date of birth');
      const e164 = toE164(values.countryIso, values.phone);
      const res = await authApi.register({
        profileCreatedBy: values.profileFor,
        fullName: values.fullName.trim(),
        dateOfBirth: toIsoDate(dob),
        phone: e164,
      });
      // Signup OTPs are issued by the mobile verification endpoint, not `/auth/otp/send`.
      await authApi.sendMobileOtp(e164);
      return { ...res, phone: e164, purpose: 'signup' };
    },
  });
}

/** Re-sends the code from the verify screen. */
export function useResendOtp() {
  return useMutation<OtpSentResponse, Error, { phone: string; purpose: OtpPurpose }>({
    mutationFn: ({ phone, purpose }) =>
      purpose === 'signup'
        ? authApi.sendMobileOtp(phone)
        : authApi.requestOtp({ phone, purpose }),
  });
}

/** Step 2: verify the OTP and start the session. */
export function useVerifyOtp() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation<User | null, Error, VerifyOtpPayload & { purpose: OtpPurpose }>({
    mutationFn: async ({ phone, code, purpose }) => {
      if (purpose === 'signup') {
        const session = await authApi.verifyMobile({ phone, otp: code });
        await signIn(session);
        return session.user;
      }

      const session = await authApi.verifyOtp({ phone, code });
      await signIn(session);
      return session.user;
    },
  });
}
