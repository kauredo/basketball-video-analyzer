import { type Box, type FieldKey, type Template, FIELD_KEYS, GLYPH_H, GLYPH_W } from "./scoreboardGlyphs.ts";

/** A box as a fraction (0 to 1) of the displayed frame, so it fits any resolution. */
export interface NormBox { x: number; y: number; w: number; h: number }
export type FieldBoxes = Partial<Record<FieldKey, NormBox>>;

export interface ScoreboardLayout {
  version: 1;
  boxes: FieldBoxes;
  teams: { home: string; away: string };
  periods: "quarters" | "halves";
  /** The period the first video in project order starts in. */
  firstPeriod: number;
  templates: Partial<Record<FieldKey, Template[]>>;
}

/** One stored reading per half second: [t, home, away, clock, shot]. */
export type StoredSample = [number, number | null, number | null, number | null, number | null];

export interface ScoreboardData { layout: ScoreboardLayout | null; readings: Record<number, StoredSample[]> }

/** A grayscale crop of the bug region, for teaching the digits. */
export interface ScoreboardCrop {
  video: number; t: number; frameWidth: number; frameHeight: number; width: number; height: number; data: Uint8Array;
}

const PADDING = 4;
const MAX_TEMPLATES = 400;
const MAX_TEAM_NAME = 40;

/** The fields the coach drew a box for, in field order. */
export const drawnFields = (boxes: FieldBoxes): FieldKey[] => FIELD_KEYS.filter(key => boxes[key]);

/** The one crop that holds every field, in pixels, padded and with even sides for ffmpeg. */
/** The middle of everything drawn, as frame fractions; the middle of the frame when nothing is. */
export function boxesCentre(boxes: FieldBoxes): { x: number; y: number } {
  const all = Object.values(boxes).filter((b): b is NormBox => Boolean(b));
  if (all.length === 0) return { x: 0.5, y: 0.5 };
  const mid = (lo: number[], hi: number[]) => (Math.min(...lo) + Math.max(...hi)) / 2;
  return { x: mid(all.map(b => b.x), all.map(b => b.x + b.w)), y: mid(all.map(b => b.y), all.map(b => b.y + b.h)) };
}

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

const templateError = (t: unknown): boolean => {
  if (!t || typeof t !== "object") return true;
  const { label, bitmap, aspect } = t as Record<string, unknown>;
  return typeof label !== "string" || !/^\d$/.test(label)
    || typeof aspect !== "number" || !Number.isFinite(aspect) || aspect <= 0 || aspect > 10
    || !Array.isArray(bitmap) || bitmap.length !== GLYPH_W * GLYPH_H
    || !bitmap.every(v => typeof v === "number" && v >= 0 && v <= 1);
};

/** Error code when a layout from the renderer can't be stored or read with, or null. */
const plainObject = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);

export function layoutError(value: unknown): string | null {
  if (!plainObject(value)) return "ERROR_SCOREBOARD_LAYOUT";
  const l = value as Record<string, unknown>;
  if (l.version !== 1 || (l.periods !== "quarters" && l.periods !== "halves")) return "ERROR_SCOREBOARD_LAYOUT";
  if (!Number.isInteger(l.firstPeriod) || (l.firstPeriod as number) < 1 || (l.firstPeriod as number) > 4) return "ERROR_SCOREBOARD_LAYOUT";
  const teams = l.teams;
  if (!plainObject(teams)) return "ERROR_SCOREBOARD_LAYOUT";
  for (const name of [teams.home, teams.away]) {
    if (typeof name !== "string" || name.trim().length === 0 || name.length > MAX_TEAM_NAME) return "ERROR_SCOREBOARD_LAYOUT";
  }
  const boxes = l.boxes;
  if (!plainObject(boxes)) return "ERROR_SCOREBOARD_LAYOUT";
  if (Object.keys(boxes).some(k => !FIELD_KEYS.includes(k as FieldKey))) return "ERROR_SCOREBOARD_LAYOUT";
  if (!boxes.home || !boxes.away) return "ERROR_SCOREBOARD_LAYOUT";
  for (const box of Object.values(boxes)) if (box !== undefined && normBoxError(box)) return "ERROR_SCOREBOARD_BOX";
  const templates = l.templates;
  if (!plainObject(templates)) return "ERROR_SCOREBOARD_LAYOUT";
  for (const [key, list] of Object.entries(templates)) {
    if (!FIELD_KEYS.includes(key as FieldKey) || !Array.isArray(list) || list.length > MAX_TEMPLATES) return "ERROR_SCOREBOARD_LAYOUT";
    if (list.some(templateError)) return "ERROR_SCOREBOARD_LAYOUT";
  }
  return null;
}

/** A layout that passed `layoutError`, with only the fields the app reads, so nothing else gets stored. */
export function cleanLayout(layout: ScoreboardLayout): ScoreboardLayout {
  const box = (b: NormBox): NormBox => ({ x: b.x, y: b.y, w: b.w, h: b.h });
  const boxes: FieldBoxes = {};
  const templates: ScoreboardLayout["templates"] = {};
  for (const key of FIELD_KEYS) {
    const b = layout.boxes[key];
    if (b) boxes[key] = box(b);
    const list = layout.templates[key];
    if (list) templates[key] = list.map(t => ({ label: t.label, bitmap: [...t.bitmap], aspect: t.aspect }));
  }
  return {
    version: 1,
    boxes,
    teams: { home: layout.teams.home.trim(), away: layout.teams.away.trim() },
    periods: layout.periods,
    firstPeriod: layout.firstPeriod,
    templates,
  };
}
