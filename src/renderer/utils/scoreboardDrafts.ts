import type { ScoreboardData, StoredSample } from "../../shared/scoreboardLayout.ts";
import type { DraftClip, Periods, Phase, Play, Sample, Team, Timeline } from "../../shared/scoreboardTimeline.ts";
import { buildTimeline, periodLabel } from "../../shared/scoreboardTimeline.ts";
import { formatDuration } from "./format.ts";

/** What each draft is tagged with. The modal turns these into category names. */
export type DraftTag = { team: Team } | { phase: Phase } | "3PT" | "FT";

export const draftTags = (play: Play): DraftTag[] => {
  const tags: DraftTag[] = [{ team: play.team }];
  if (play.kind === "FT") return [...tags, "FT"];
  if (play.phase) tags.push({ phase: play.phase });
  if (play.kind === "3PT") tags.push("3PT");
  return tags;
};

/** "Q3 6:55 CDC/AAUBI 3PT", without the clock when the bug has none. */
export const draftTitle = (play: Play, periods: Periods, teams: Record<Team, string>): string =>
  [
    play.period !== null ? periodLabel(play.period, periods) : null,
    play.clock !== null ? formatDuration(play.clock) : null,
    teams[play.team],
    play.kind,
  ].filter(Boolean).join(" ");

/** The readings in project video order, as the timeline takes them. */
export const samplesFrom = (recordingIds: number[], readings: Record<number, StoredSample[]>): Sample[] =>
  recordingIds.flatMap((id, video) =>
    (readings[id] ?? []).map(([t, home, away, clock, shot]) => ({ video, t, home, away, clock, shot })));

/** The game the project's readings describe, or null before anything was read. */
export const gameFrom = (recordingIds: number[], data: ScoreboardData): Timeline | null => {
  if (!data.layout) return null;
  const samples = samplesFrom(recordingIds, data.readings);
  return samples.length ? buildTimeline(samples, { firstPeriod: data.layout.firstPeriod }) : null;
};

/** A draft already cut: an existing clip on the same video covers more than half of it. */
export const alreadyCut = (draft: DraftClip, clips: { start_time: number; end_time: number }[]): boolean => {
  const length = draft.end - draft.start;
  return clips.some(clip => Math.min(clip.end_time, draft.end) - Math.max(clip.start_time, draft.start) > length / 2);
};

/** The colours new categories take: the swatches the project doesn't use yet, in order. */
export const nextColours = (swatches: string[], used: string[], count: number): string[] => {
  if (swatches.length === 0) return [];
  const taken = new Set(used.map(c => c.toUpperCase()));
  const free = swatches.filter(s => !taken.has(s.toUpperCase()));
  const pool = free.length ? free : swatches;
  return Array.from({ length: count }, (_, i) => pool[i % pool.length]);
};

/**
 * Which of `names` the project has as a top-level category (matched without
 * case or surrounding space), and the ones to create, with their colours.
 */
export const categoryPlan = (
  names: string[],
  categories: { id?: number; name: string; color: string; parent_id?: number | null }[],
  swatches: string[],
): { existing: Map<string, number>; create: { name: string; color: string }[] } => {
  const key = categoryKey;
  const topLevel = categories.filter(c => !c.parent_id && c.id !== undefined);
  const existing = new Map<string, number>();
  for (const c of topLevel) if (!existing.has(key(c.name))) existing.set(key(c.name), c.id!);
  const missing = [...new Map(names.filter(n => !existing.has(key(n))).map(n => [key(n), n])).values()];
  const colours = nextColours(swatches, topLevel.map(c => c.color), missing.length);
  return { existing, create: missing.map((name, i) => ({ name, color: colours[i] })) };
};

/** The key `categoryPlan` matches names on. */
export const categoryKey = (name: string): string => name.trim().toLowerCase();
