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
