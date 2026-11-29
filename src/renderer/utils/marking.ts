// Where the coach is in cutting a clip: no marks, Mark In set, or both set.

export type MarkPhase = "idle" | "marking" | "marked";

export function markPhase(markIn: number | null, markOut: number | null): MarkPhase {
  if (markIn === null) return "idle";
  return markOut === null ? "marking" : "marked";
}

/** While marking, the time from Mark In to the playhead (never negative); once marked, Out minus In. */
export function liveDuration(markIn: number | null, markOut: number | null, current: number): number | null {
  const phase = markPhase(markIn, markOut);
  if (phase === "idle") return null;
  if (phase === "marked") return (markOut as number) - (markIn as number);
  return Math.max(0, current - (markIn as number));
}

/** The span to paint as the clip being cut, or null when nothing is marked. */
export function markedRegion(
  markIn: number | null,
  markOut: number | null,
  current: number,
): { start: number; end: number } | null {
  const phase = markPhase(markIn, markOut);
  if (phase === "idle") return null;
  const start = markIn as number;
  if (phase === "marked") return { start, end: markOut as number };
  return { start, end: Math.max(start, current) };
}
