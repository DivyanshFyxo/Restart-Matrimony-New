/** Location row as the API returns it: `{ id, name }`. */
export type Place = { id: string; name: string };

/**
 * Display name of a location value. The API sends `{ id, name }` or null;
 * plain strings are still accepted for payloads cached before that change.
 */
export function placeName(value: unknown): string | undefined {
  const name =
    value && typeof value === 'object' && 'name' in value ? (value as { name: unknown }).name : value;
  return typeof name === 'string' && name.trim() ? name.trim() : undefined;
}

/** Id of a location object, or undefined when it is not set. */
export function placeId(value: unknown): string | undefined {
  const id = value && typeof value === 'object' && 'id' in value ? (value as { id: unknown }).id : undefined;
  return typeof id === 'string' && id ? id : undefined;
}
