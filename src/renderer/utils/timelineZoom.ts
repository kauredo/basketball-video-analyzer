// Timeline zoom geometry. Widths are CSS px: the content is zoom × viewport
// wide, the sticky label column covers its first labelPx, and times map onto
// the rest.

import type { MarkPhase } from "./marking";

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 120;
export const MARK_TARGET_PX = 70;
export const MARK_TARGET_SECONDS = 15;
export const ZOOM_STEPS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 120];
const TICK_INTERVALS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
export const TICK_MIN_PX = 100;

export interface Geometry {
  duration: number;
  viewportPx: number;
  labelPx: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const validGeometry = (g: Geometry): boolean =>
  Number.isFinite(g.duration) &&
  g.duration > 0 &&
  Number.isFinite(g.viewportPx) &&
  Number.isFinite(g.labelPx) &&
  g.viewportPx > g.labelPx;

export function pxPerSecond(g: Geometry, zoom: number): number {
  return (zoom * g.viewportPx - g.labelPx) / g.duration;
}

/** Smallest zoom that gives MARK_TARGET_SECONDS at least MARK_TARGET_PX, never below `current`. */
export function markingZoom(g: Geometry, current: number): number {
  if (!validGeometry(g)) return current;
  const needed = ((MARK_TARGET_PX / MARK_TARGET_SECONDS) * g.duration + g.labelPx) / g.viewportPx;
  return clamp(Math.max(current, needed), MIN_ZOOM, MAX_ZOOM);
}

/** scrollLeft that puts `time` at 40% of the visible track window. */
export function scrollToTime(g: Geometry, zoom: number, time: number): number {
  if (!validGeometry(g)) return 0;
  const raw = time * pxPerSecond(g, zoom) - 0.4 * (g.viewportPx - g.labelPx);
  return clamp(raw, 0, Math.max(0, zoom * g.viewportPx - g.viewportPx));
}

/** Leaves the scroll alone while the playhead sits in 10%-85% of the visible window. */
export function followScroll(g: Geometry, zoom: number, time: number, scrollLeft: number): number {
  if (!validGeometry(g)) return scrollLeft;
  const at = (time * pxPerSecond(g, zoom) - scrollLeft) / (g.viewportPx - g.labelPx);
  return at >= 0.1 && at <= 0.85 ? scrollLeft : scrollToTime(g, zoom, time);
}

export function visibleRange(g: Geometry, zoom: number, scrollLeft: number): { start: number; end: number } {
  if (!validGeometry(g)) return { start: 0, end: Math.max(0, g.duration || 0) };
  const pps = pxPerSecond(g, zoom);
  return {
    start: clamp(scrollLeft / pps, 0, g.duration),
    end: clamp((scrollLeft + g.viewportPx - g.labelPx) / pps, 0, g.duration),
  };
}

export function zoomTransition(prev: MarkPhase, next: MarkPhase): "enter" | "exit" | null {
  if (prev === next) return null;
  if (next === "marking") return "enter";
  if (prev === "marking") return "exit";
  return null;
}

/**
 * What a change of marks asks of the zoom: zoom in on Mark In, restore on
 * leaving marking, or re-centre when Mark In moves while marking.
 */
export function markZoomAction(
  prevPhase: MarkPhase,
  nextPhase: MarkPhase,
  prevIn: number | null,
  markIn: number | null,
): "enter" | "exit" | "recentre" | null {
  const step = zoomTransition(prevPhase, nextPhase);
  if (step) return step;
  return nextPhase === "marking" && markIn !== null && markIn !== prevIn ? "recentre" : null;
}

/** The previous or next ZOOM_STEPS entry from any zoom. */
export function stepZoom(current: number, direction: -1 | 1): number {
  const eps = 1e-6;
  if (direction === 1) return ZOOM_STEPS.find(s => s > current + eps) ?? MAX_ZOOM;
  return [...ZOOM_STEPS].reverse().find(s => s < current - eps) ?? MIN_ZOOM;
}

/** The smallest "nice" interval with at least TICK_MIN_PX between ticks, and the tick times. */
export function rulerTicks(g: Geometry, zoom: number): { interval: number; times: number[] } {
  if (!validGeometry(g)) return { interval: TICK_INTERVALS[TICK_INTERVALS.length - 1], times: [] };
  const pps = pxPerSecond(g, zoom);
  const interval =
    TICK_INTERVALS.find(s => s * pps >= TICK_MIN_PX) ?? TICK_INTERVALS[TICK_INTERVALS.length - 1];
  const times: number[] = [];
  for (let t = 0; t <= g.duration; t += interval) times.push(t);
  return { interval, times };
}
