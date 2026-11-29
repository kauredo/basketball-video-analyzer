// Present mode: the playlist progress strip and the idle timeout.

export type SegmentState = "played" | "current" | "upcoming";

export const IDLE_MS = 3000;

export function progressSegments(
  total: number,
  currentIndex: number,
  clipFraction: number,
): Array<{ state: SegmentState; fill: number }> {
  const fraction = Number.isNaN(clipFraction) ? 0 : Math.min(1, Math.max(0, clipFraction));
  return Array.from({ length: Math.max(0, total) }, (_, i) => {
    if (i < currentIndex) return { state: "played", fill: 1 };
    if (i === currentIndex) return { state: "current", fill: fraction };
    return { state: "upcoming", fill: 0 };
  });
}

/** Above 30 clips the gaps shrink so every segment keeps a visible width. */
export function segmentGapPx(total: number): number {
  return total > 30 ? 2 : 8;
}
