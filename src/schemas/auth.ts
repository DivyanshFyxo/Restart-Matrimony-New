import { z } from 'zod';

import { COUNTRIES, COUNTRY_ISOS } from '@/constants/countries';
import { ageOn, MAX_AGE, MIN_AGE, parseDob } from '@/utils/date';

/** Letters of any script with their vowel signs, plus the marks used inside names. */
const NAME_PATTERN = /^\p{L}[\p{L}\p{M}\u200c\u200d .'’-]*$/u;

// ---- Forms ----

export const OTP_LENGTH = 6;

const phoneShape = {
  countryIso: z.enum(COUNTRY_ISOS),
  phone: z.string().trim().min(1, 'Enter your mobile number'),
};

type PhoneShape = { countryIso: (typeof COUNTRY_ISOS)[number]; phone: string };

function checkPhone(value: PhoneShape, ctx: z.RefinementCtx): void {
  const country = COUNTRIES[value.countryIso];
  if (value.phone.length === 0 || country.pattern.test(value.phone)) return;
  const message =
    value.phone.length < country.maxLength
      ? `Enter all ${country.maxLength} digits`
      : value.countryIso === 'IN'
        ? 'Indian mobile numbers start with 6, 7, 8 or 9'
        : 'Enter a valid mobile number';
  ctx.addIssue({ code: 'custom', path: ['phone'], message });
}

export const phoneLoginSchema = z.object(phoneShape).superRefine(checkPhone);

export type PhoneLoginValues = z.infer<typeof phoneLoginSchema>;

export const PROFILE_FOR = ['SELF', 'DAUGHTER', 'SON', 'COUSIN', 'SISTER', 'BROTHER', 'UNCLE', "FATHER", "MOTHER", "AUNT", "RELATIVE", "FRIEND", "OTHER"] as const;
//  \"SELF\"|\"FATHER\"|\"MOTHER\"|\"BROTHER\"|\"SISTER\"|\"SON\"|\"DAUGHTER\"|\"UNCLE\"|\"AUNT\"|\"COUSIN\"|\"RELATIVE\"|\"FRIEND\"|\"OTHER\"",
export type ProfileFor = (typeof PROFILE_FOR)[number];

export const signupSchema = z
  .object({
    profileFor: z.enum(PROFILE_FOR, { error: 'Choose who this profile is for' }),
    fullName: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .max(60, 'Name is too long')
      .regex(NAME_PATTERN, 'Use letters only')
      .refine((name) => (name.match(/\p{L}/gu)?.length ?? 0) >= 2, 'Enter the full name'),
    dob: z
      .string()
      .min(1, 'Date of birth is required')
      .superRefine((value, ctx) => {
        const date = parseDob(value);
        if (!date) {
          ctx.addIssue({ code: 'custom', message: 'Enter a valid date (DD/MM/YYYY)' });
          return;
        }
        if (date > new Date()) {
          ctx.addIssue({ code: 'custom', message: 'Date of birth cannot be in the future' });
          return;
        }
        const age = ageOn(date);
        if (age < MIN_AGE) ctx.addIssue({ code: 'custom', message: `Must be at least ${MIN_AGE} years old` });
        else if (age > MAX_AGE) ctx.addIssue({ code: 'custom', message: 'Enter a valid date of birth' });
      }),
    ...phoneShape,
  })
  .superRefine(checkPhone);

export type SignupValues = z.infer<typeof signupSchema>;

// ---- API payloads ----

export type OtpPurpose = 'login' | 'signup';

export type RequestOtpPayload = { phone: string; purpose: OtpPurpose };

export type VerifyOtpPayload = { phone: string; code: string };

/** `/auth/mobile/verify` identifies the pending signup by mobile + OTP. */
export type VerifyMobilePayload = { phone: string; otp: string };

export type RegisterPayload = {
  /** Backend field name for the `profileFor` form value. */
  profileCreatedBy: ProfileFor;
  fullName: string;
  /** YYYY-MM-DD */
  dateOfBirth: string;
  phone: string;
};

// ---- API responses (validated at the network boundary) ----

export const userSchema = z
  .object({
    id: z.union([z.string(), z.number()]),
    name: z.string().nullable().optional(),
    firstName: z.string().nullable().optional(),
    lastName: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    mobile: z.string().nullable().optional(),
    email: z.email().nullable().optional(),
    avatarUrl: z.string().nullable().optional(),
  })
  .transform((value) => {
    const name =
      value.name?.trim() ||
      [value.firstName, value.lastName].filter(Boolean).join(' ').trim() ||
      'Member';

    const phone = value.phone ?? value.mobile;

    return {
      id: String(value.id),
      name,
      ...(phone ? { phone } : {}),
      ...(value.email ? { email: value.email } : {}),
      ...(value.avatarUrl ? { avatarUrl: value.avatarUrl } : {}),
    };
  });

export type User = z.infer<typeof userSchema>;

export const tokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

export type AuthTokens = z.infer<typeof tokensSchema>;

export const loginResponseSchema = tokensSchema.extend({
  user: userSchema,
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const otpRequestResponseSchema = z.object({
  userId: z.string().min(1),
  phone: z.string().min(1).optional(),
  resendInSeconds: z.number().int().positive().optional(),
});

export type OtpRequestResponse = z.infer<typeof otpRequestResponseSchema>;

/**
 * The mobile OTP endpoints may return an empty payload, so everything here is
 * optional. The verify screen only reads `resendInSeconds`.
 */
export const otpSentResponseSchema = z
  .object({
    userId: z.string().min(1).optional(),
    phone: z.string().min(1).optional(),
    resendInSeconds: z.number().int().positive().optional(),
  })
  .nullish()
  .transform((value) => value ?? {});

export type OtpSentResponse = z.infer<typeof otpSentResponseSchema>;

/** Signup finishes on `/auth/mobile/verify`, which returns tokens. */
export const verifyMobileResponseSchema = tokensSchema.extend({
  user: userSchema.nullish().transform((value) => value ?? null),
});

export type VerifyMobileResponse = z.infer<typeof verifyMobileResponseSchema>;

/** Some backends rotate the refresh token, some don't. */
export const refreshResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1).optional(),
});
