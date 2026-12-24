/**
 * Shared profile-related utilities used across screens.
 */

/**
 * Returns a deduplicated array of photo URIs from a profile object,
 * starting with the profile photo followed by any additional photos.
 * Empty / null / undefined values are filtered out.
 */
export function getProfilePhotos(profile: {
  profilePhoto?: string | null;
  photos?: string[] | null;
}): string[] {
  const list = [profile?.profilePhoto, ...(profile?.photos ?? [])].filter(
    (photo): photo is string => Boolean(photo),
  );
  return Array.from(new Set(list));
}

/** Most photos a member can add. */
export const MAX_PHOTOS = 6;
