import type { Href } from "expo-router";

import type { IconName } from "@/components/ui/IconButton";

export type SidebarMenuId =
  | "account"
  | "preferences"
  | "security"
  | "payments"
  | "linked"
  | "data"
  | "appearance"
  | "kyc"
  | "invite"
  | "rate"
  | "help"
  | "saved"
  | "liked"
  | "interest";

export type SidebarMenuItemConfig = {
  id: SidebarMenuId;
  label: string;
  description?: string;
  icon: IconName;
  href: Href;
  badge?: string;
  badgeTone?: "primary" | "danger";
};

export type SidebarMenuGroup = {
  id: string;
  title: string;
  items: SidebarMenuItemConfig[];
};

export const SIDEBAR_MENU_GROUPS: SidebarMenuGroup[] = [
  {
    id: "settings",
    title: "Settings",
    items: [
      // {
      //   id: 'preferences',
      //   label: 'Preferences',
      //   description: 'Notifications & alerts',
      //   icon: 'settings-outline',
      //   href: '/settings/preferences',
      // },
      {
        id: "kyc",
        label: "KYC Verification",
        description: "Get your verified badge",
        icon: "id-card-outline",
        href: "/settings/kyc",
        badge: "Pending",
        badgeTone: "danger",
      },
      {
        id: "saved",
        label: "Saved Profiles",
        description: "Profiles you have bookmarked",
        icon: "bookmark-outline",
        href: "/screen/saved-profiles" as Href,
      },
      {
        id: "liked",
        label: "Liked Profiles",
        description: "Profiles you've liked",
        icon: "heart-outline",
        href: "/screen/liked-profiles" as Href,
      },
      {
        id: "interest",
        label: "Interested Profiles",
        description: "Profiles who've shown interest in you",
        icon: "people-outline",
        href: "/screen/interests-profile" as Href,
      },
      // {
      //   id: 'security',
      //   label: 'Accounts & Security',
      //   description: 'Password & sign-in',
      //   icon: 'person-outline',
      //   href: '/settings/security',
      // },
      // {
      //   id: 'payments',
      //   label: 'Payment Methods',
      //   description: 'Cards & billing',
      //   icon: 'wallet-outline',
      //   href: '/settings/payments',
      // },
      // {
      //   id: 'linked',
      //   label: 'Linked Accounts',
      //   description: 'Connected profiles',
      //   icon: 'swap-vertical-outline',
      //   href: '/settings/linked',
      // },
      // {
      //   id: 'data',
      //   label: 'Data & Analytics',
      //   description: 'Usage & exports',
      //   icon: 'bar-chart-outline',
      //   href: '/settings/data',
      // },
      // {
      //   id: 'appearance',
      //   label: 'App Appearance',
      //   description: 'Theme & language',
      //   icon: 'eye-outline',
      //   href: '/settings/appearance',
      // },
    ],
  },
  {
    id: "more",
    title: "More",
    items: [
      {
        id: "help",
        label: "Help & Support",
        description: "FAQs & contact us",
        icon: "document-text-outline",
        href: "/settings/help",
      },
      // {
      //   id: "invite",
      //   label: "Invite Your Friends",
      //   description: "Share & earn rewards",
      //   icon: "people-outline",
      //   href: "/settings/invite",
      // },
      {
        id: "rate",
        label: "Rate us",
        description: "Tell us how we did",
        icon: "star-outline",
        href: "/settings/rate",
      },
    ],
  },
];

export const SIDEBAR_ITEMS: SidebarMenuItemConfig[] =
  SIDEBAR_MENU_GROUPS.flatMap((group) => group.items);

export function sidebarItemFor(
  id: string | null,
): SidebarMenuItemConfig | undefined {
  return SIDEBAR_ITEMS.find((item) => item.id === id);
}
