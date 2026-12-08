/**
 * Shared layout helpers used across screens.
 */

/**
 * Calculates the width of a single card in a uniform grid.
 *
 * @param width - Screen width
 * @param horizontalPadding - Total horizontal padding (e.g. spacing.lg * 2)
 * @param gap - Gap between columns
 * @param columns - Number of columns
 */
export function calculateCardWidth({
  width,
  horizontalPadding,
  gap,
  columns = 2,
}: {
  width: number;
  horizontalPadding: number;
  gap: number;
  columns?: number;
}): number {
  return (width - horizontalPadding - gap * (columns - 1)) / columns;
}
