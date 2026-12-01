import type { Box, FieldKey } from "./scoreboardGlyphs.ts";

/** A box as a fraction (0 to 1) of the displayed frame, so it fits any resolution. */
export interface NormBox { x: number; y: number; w: number; h: number }
export type FieldBoxes = Partial<Record<FieldKey, NormBox>>;

const PADDING = 4;

/** The one crop that holds every field, in pixels, padded and with even sides for ffmpeg. */
export function unionRegion(boxes: FieldBoxes, frameWidth: number, frameHeight: number): Box | null {
  const all = Object.values(boxes).filter((b): b is NormBox => Boolean(b));
  if (all.length === 0) return null;
  let x0 = Math.floor(Math.min(...all.map(b => b.x)) * frameWidth) - PADDING;
  let y0 = Math.floor(Math.min(...all.map(b => b.y)) * frameHeight) - PADDING;
  const x1 = Math.ceil(Math.max(...all.map(b => b.x + b.w)) * frameWidth) + PADDING;
  const y1 = Math.ceil(Math.max(...all.map(b => b.y + b.h)) * frameHeight) + PADDING;
  x0 = Math.max(0, x0 - (x0 % 2));
  y0 = Math.max(0, y0 - (y0 % 2));
  const even = (n: number) => n - (n % 2);
  const w = even(Math.min(frameWidth, x1) - x0);
  const h = even(Math.min(frameHeight, y1) - y0);
  return w >= 2 && h >= 2 ? { x: x0, y: y0, w, h } : null;
}

/** Each field's box in pixels inside `region`. */
export function fieldBoxes(boxes: FieldBoxes, region: Box, frameWidth: number, frameHeight: number): Partial<Record<FieldKey, Box>> {
  const out: Partial<Record<FieldKey, Box>> = {};
  for (const [key, b] of Object.entries(boxes) as [FieldKey, NormBox | undefined][]) {
    if (!b) continue;
    out[key] = {
      x: Math.round(b.x * frameWidth) - region.x,
      y: Math.round(b.y * frameHeight) - region.y,
      w: Math.round(b.w * frameWidth),
      h: Math.round(b.h * frameHeight),
    };
  }
  return out;
}

const fraction = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1;

/** Error code when a box from the renderer is not a usable fraction of the frame, or null. */
export function normBoxError(value: unknown): string | null {
  if (!value || typeof value !== "object") return "ERROR_SCOREBOARD_BOX";
  const { x, y, w, h } = value as Record<string, unknown>;
  if (![x, y, w, h].every(fraction)) return "ERROR_SCOREBOARD_BOX";
  const b = value as NormBox;
  if (b.w <= 0 || b.h <= 0 || b.x + b.w > 1 + 1e-9 || b.y + b.h > 1 + 1e-9) return "ERROR_SCOREBOARD_BOX";
  return null;
}
