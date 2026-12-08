/**
 * Shared search / filter utilities used across list screens.
 */

/**
 * Generic fuzzy-ish substring match used by messages and notifications lists.
 * Returns true when the item's name or a configurable text field contains the
 * query (case-insensitive). An empty query matches everything.
 */
export function matchesQuery(
  item: Record<string, unknown>,
  query: string,
  options: {
    nameKey?: string;
    textKey?: string;
  } = {},
): boolean {
  if (!query) return true;
  const q = query.trim().toLowerCase();
  const nameKey = options.nameKey ?? "name";
  const textKey = options.textKey ?? "lastMessage";

  const name = String(item[nameKey] ?? "").toLowerCase();
  if (name.includes(q)) return true;

  const text = String(item[textKey] ?? "").toLowerCase();
  if (text.includes(q)) return true;

  return false;
}
