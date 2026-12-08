/**
 * Shared formatting utilities used across screens.
 * Centralises these here so every screen uses the same logic.
 */

/**
 * Converts UPPER_CASE / ENUM-style strings into Title Case.
 * e.g. "NOT_SPECIFIED" -> "Not Specified", "doctor" -> "doctor"
 */
export function formatValue(
  value: string | number | undefined | null,
): string {
  if (value === undefined || value === null) return "";
  const str = String(value).trim();
  if (!str) return "";

  // If it looks like ENUM/UPPER_CASE, format it properly
  if (str.includes("_") || str === str.toUpperCase()) {
    return str
      .toLowerCase()
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }
  return str;
}

/**
 * Builds a display name from a profile-like object.
 * Falls back to firstName + lastName, then "Member".
 */
export function getDisplayName(profile: {
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}): string {
  if (profile?.name?.trim()) return profile.name.trim();
  const parts = [profile?.firstName, profile?.lastName].filter(Boolean);
  if (parts.length) return parts.join(" ");
  return "Member";
}
