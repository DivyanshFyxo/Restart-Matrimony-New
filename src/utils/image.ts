import MaleAvatar from '@assets/images/male-avatar.png';
import FemaleAvatar from '@assets/images/female-avatar.png';
import EmptyProfile from '@assets/images/profile-placeholder.png';
import type { ImageSource as ExpoImageSource } from 'expo-image';

import type { ImageSource } from '@/schemas/home';

/**
 * Maps API/mocked image refs to what expo-image expects.
 * Remote URLs become `{ uri }`; bundled assets (`require(...)`, a number on native and an
 * asset object on web) are passed through untouched.
 */
export function toImageSource(source: ImageSource | undefined): ExpoImageSource | number | undefined {
  if (source === undefined) return undefined;
  return typeof source === 'string' ? { uri: source } : source;
}

function genderAvatar(gender?: string | null): number {
  if (/^male$/i.test(gender ?? '')) return MaleAvatar;
  if (/^female$/i.test(gender ?? '')) return FemaleAvatar;
  return EmptyProfile;
}

/**
 * Profile photos always render something: missing, blank or bundled refs resolve to
 * a gender-appropriate avatar (male/female) or the shared EmptyProfile illustration.
 */
export function profileImageSource(
  source: ImageSource | null | undefined,
  gender?: string | null,
): ExpoImageSource | number {
  if (source === undefined || source === null) return genderAvatar(gender);
  if (typeof source === 'string') {
    const uri = source.trim();
    return uri ? { uri } : genderAvatar(gender);
  }
  return source;
}
