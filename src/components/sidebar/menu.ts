import type { Href } from "expo-router";

import type { AppIconName } from "@/components/ui/AppIcon";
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
  | "interest"
  | "meter";

export type SidebarMenuItemConfig = {
  id: SidebarMenuId;
  label: string;
  description?: string;
  icon: IconName;
  /** Drawn icon used in the drawer. */
  art: AppIconName;
  href: Href;
  badge?: string;
  badgeTone?: "primary" | "danger";
};

export type SidebarMenuGroup = {
  id: string;
  title: string;
  items: SidebarMenuItemConfig[];
};

/** Lists people open most, shown as tiles at the top of the drawer. */
export const SIDEBAR_SHORTCUTS: SidebarMenuItemConfig[] = [
  {
    id: "saved",
    label: "Saved",
    description: "Profiles you have bookmarked",
    icon: "bookmark-outline",
    art: "bookmark",
    href: "/screen/saved-profiles" as Href,
  },
  {
    id: "liked",
    label: "Liked",
    description: "Profiles you've liked",
    icon: "heart-outline",
    art: "heart",
    href: "/screen/liked-profiles" as Href,
  },
  {
    id: "interest",
    label: "Interests",
    description: "Profiles who've shown interest in you",
    icon: "people-outline",
    art: "letter",
    href: "/screen/interests-profile" as Href,
  },
];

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
        art: "id-card",
        href: "/settings/kyc",
      },
      {
        id: "meter",
        label: "Restart Meter",
        description: "How ready you are for a new start",
        icon: "speedometer-outline",
        art: "meter",
        href: "/screen/restart-meter",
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
        art: "support",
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
        art: "star",
        href: "/settings/rate",
      },
    ],
  },
];

export const SIDEBAR_ITEMS: SidebarMenuItemConfig[] =
  [...SIDEBAR_SHORTCUTS, ...SIDEBAR_MENU_GROUPS.flatMap((group) => group.items)];

export function sidebarItemFor(
  id: string | null,
): SidebarMenuItemConfig | undefined {
  return SIDEBAR_ITEMS.find((item) => item.id === id);
}
