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

/**
 * Profile photos always render something: missing, blank or bundled refs resolve to
 * the shared EmptyProfile illustration instead of an empty tile.
 */
export function profileImageSource(
  source: ImageSource | null | undefined,
): ExpoImageSource | number {
  if (source === undefined || source === null) return EmptyProfile;
  if (typeof source === 'string') {
    const uri = source.trim();
    return uri ? { uri } : EmptyProfile;
  }
  return source;
}
