import type { ProfileSummary } from '@/schemas/home';

/** Human label for a recent-interaction type from the home feed. */
export function getInteractionLabel(type?: string): string | null {
  if (!type) return null;

  switch (type) {
    case 'LIKE':
      return 'Liked you';
    case 'SAVE':
      return 'Saved you';
    case 'VIEW':
      return 'Viewed you';
    case 'INTEREST':
      return 'Sent interest';
    case 'CHAT':
      return 'Chatted with you';
    default:
      return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
  }
}

/** Icon shown in the interaction badge. */
export function getInteractionIcon(
  type?: string,
): 'heart' | 'bookmark' | 'eye' | 'sparkles' {
  switch (type) {
    case 'LIKE':
      return 'heart';
    case 'SAVE':
      return 'bookmark';
    case 'VIEW':
      return 'eye';
    default:
      return 'sparkles';
  }
}

/** Short, friendly timestamp for recent interactions: Today / Yesterday / 7 Dec. */
export function formatInteractionTime(value?: string): string {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

/** Two-letter initials used when a profile has no photo. */
export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

/** Name, age and city in the one-line format used across activity cards. */
export function getProfileSubtitle(profile: ProfileSummary): string {
  return [profile.city, profile.profession].filter(Boolean).join(' · ');
}
