/**
 * Trello-style ordering using numeric positions.
 *
 * - When dropping between two items: average(prev, next)
 * - When dropping at top: next - 1000
 * - When dropping at bottom: prev + 1000
 *
 * If numbers get too close after many operations, you can re-normalize by reindexing.
 */
export function computeNewPosition(prev?: number | null, next?: number | null): number {
  const GAP = 1000;

  if (prev == null && next == null) return GAP;
  if (prev == null && next != null) return next - GAP;
  if (prev != null && next == null) return prev + GAP;

  // both present
  const mid = (prev! + next!) / 2;
  // If mid collapses (very close), just add a small delta
  if (mid === prev || mid === next) return prev! + 1;
  return mid;
}
