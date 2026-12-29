import type { AppIconName } from "@/components/ui/AppIcon";

/**
 * What the plans page says. Price and features match the FAQ
 * (src/content/help.ts) and About us; change them together.
 */
export const PREMIUM_PRICE = "\u20B9150.99";
export const PREMIUM_PERIOD = "month";

/**
 * No member payment API exists yet. Turn this on together with a real
 * checkout in app/settings/premium.tsx.
 */
export const PREMIUM_ON_SALE = false;

export type PlanFeature = {
  title: string;
  description: string;
  icon: AppIconName;
};

export const PREMIUM_FEATURES: PlanFeature[] = [
  {
    title: "Unlimited swipes",
    description: "Keep looking for as long as you like.",
    icon: "heart",
  },
  {
    title: "Unlimited chats",
    description: "Talk to everyone you connect with.",
    icon: "chat",
  },
  {
    title: "Unlimited Matchmaker AI",
    description: "No daily limit on your conversations.",
    icon: "people",
  },
  {
    title: "Advanced AI customisation",
    description: "More control over how Matchmaker AI helps you.",
    icon: "settings",
  },
  {
    title: "No ads",
    description: "Nothing between you and the people you meet.",
    icon: "trust",
  },
  {
    title: "Early access",
    description: "Try new features first.",
    icon: "horizon",
  },
  {
    title: "Priority support",
    description: "Your questions go to the front of the queue.",
    icon: "bell",
  },
];

export const FREE_FEATURES = [
  "Matchmaker AI",
  "Verification",
  "Daily matches",
  "Chat requests",
] as const;
