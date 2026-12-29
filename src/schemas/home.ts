import { z } from "zod";

/**
 * Remote URL from the API, or a bundled asset (require(...)) used by mocks/fallbacks.
 * Components pass it to expo-image via `toImageSource()`.
 */
export const imageSourceSchema = z.union([z.string().min(1), z.number()]);
export type ImageSource = z.infer<typeof imageSourceSchema>;

export const zodiacSchema = z.enum([
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
]);

export const profileSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().int().positive().optional(),
  gender: z.string().optional(),
  city: z.string().optional(),
  profession: z.string().optional(),
  photo: imageSourceSchema.optional(),
  zodiac: zodiacSchema.optional().catch(undefined),
  distanceKm: z.number().nonnegative().optional(),
  /** 0–100 compatibility score from the matchmaker. */
  matchPercent: z.number().min(0).max(100).optional(),
  /** e.g. LIKE / SAVE on the recent-interactions feed. */
  interactionType: z.string().optional(),
  interactionAt: z.string().optional(),
  /** e.g. SENT / PENDING_SENT / RECEIVED / ACCEPTED, when the API provides it. */
  interestStatus: z.string().optional(),
  isFavorite: z.boolean().default(false),
});
export type ProfileSummary = z.infer<typeof profileSummarySchema>;

export const bannerSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  ctaLabel: z.string(),
  /** What the CTA does; unknown values from a newer API fall back to 'none'. */
  action: z.enum(["chat", "upgrade", "verify", "match", "none"]).catch("none"),
  illustration: imageSourceSchema.optional(),
});
export type Banner = z.infer<typeof bannerSchema>;

export const homeUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  bio: z.string().default(""),
  avatar: imageSourceSchema.optional(),
  profileCompletion: z.number().min(0).max(100).default(0),
  basicInfoCompleted: z.boolean().default(true),
  kycStatus: z.enum(["pending", "in_review", "verified"]).default("pending"),
  plan: z.enum(["free", "premium"]).default("free"),
  photoCount: z.number().int().nonnegative().default(0),
});
export type HomeUser = z.infer<typeof homeUserSchema>;

export const howItWorksStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  icon: z.enum(["story", "matches", "moment"]).catch("story"),
});
export type HowItWorksStep = z.infer<typeof howItWorksStepSchema>;

export const proTipSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  image: imageSourceSchema,
});
export type ProTip = z.infer<typeof proTipSchema>;

export const homeFeedSchema = z.object({
  user: homeUserSchema,
  banners: z.array(bannerSchema).default([]),
  recentInteractions: z.array(profileSummarySchema).default([]),
  matches: z.array(profileSummarySchema).default([]),
  howItWorks: z.array(howItWorksStepSchema).default([]),
  proTips: z.array(proTipSchema).default([]),
});
export type HomeFeed = z.infer<typeof homeFeedSchema>;

export const favoritesResponseSchema = z.object({
  items: z.array(profileSummarySchema),
});
