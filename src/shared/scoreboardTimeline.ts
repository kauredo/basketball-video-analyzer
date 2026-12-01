// Turns score-bug readings (two a second) into the game: every basket and free
// throw, the period and game clock at any moment, possessions and runs. No
// league is assumed: the period length and the shot clock's values come from
// the readings.

import type { Quarter } from "./quarters.ts";

export interface Sample {
  /** Index of the recording in the project's video order. */
  video: number;
  /** Seconds into that recording. */
  t: number;
  home: number | null;
  away: number | null;
  clock: number | null;
  shot: number | null;
}

export type Team = "home" | "away";
export type Phase = "transition" | "half court" | "late clock" | "second chance";
export type Periods = "quarters" | "halves";

export interface Play {
  video: number;
  t: number;
  team: Team;
  pts: number;
  kind: "FT" | "2PT" | "3PT";
  period: number | null;
  clock: number | null;
  shotLeft: number | null;
  phase: Phase | null;
  /** The score once this play counted. */
  home: number;
  away: number;
}

export interface Run { team: Team; points: number; from: Play; to: Play }

export interface Timeline {
  plays: Play[];
  /** Score at the end of each period the readings reach. */
  periods: { period: number; home: number; away: number }[];
  final: { home: number; away: number };
  /** Possessions with a known team, or null without a shot clock. */
  possessions: { home: number; away: number } | null;
  runs: Run[];
  stateAt(video: number, t: number): { period: number | null; clock: number | null } | null;
}

export interface DraftClip { video: number; start: number; end: number; play: Play }

const HOLD = 3;
const STEP_MERGE_SECONDS = 8;
const PERIOD_JUMP_SECONDS = 60;
const TRANSITION_SECONDS = 8;
const LATE_CLOCK_SECONDS = 5;
const MADE_RESET_SECONDS = 5;
const CLIP_BEFORE = 9;
const CLIP_AFTER = 1.5;

interface Row extends Sample { homeS: number | null; awayS: number | null; period: number | null }

// A basket is at most 3 points, and a free-throw pair or steps add up later.
// A bigger jump is the bug coming back after being hidden, or a new
// recording that starts later in the game, not a play.
const MAX_STEP = 3;
// A misread tens digit (66 as 76) can hold for HOLD samples, so a jump bigger
// than a basket has to hold for 5 s. So does a lower score: the table taking
// back a basket, or zeroing a score it tested before the game.
const JUMP_HOLD = 10;

/** A new value counts once it holds for HOLD samples, or JUMP_HOLD for a big jump or a drop. Null until the first one does. */
const stabilise = (rows: Sample[], key: "home" | "away"): (number | null)[] => {
  let current: number | null = null;
  return rows.map((r, i) => {
    const value = r[key];
    if (value !== null && value !== current) {
      const hold = current !== null && (value - current > MAX_STEP || value < current) ? JUMP_HOLD : HOLD;
      let holds = true;
      for (let j = i; j < Math.min(i + hold, rows.length); j++) if (rows[j][key] !== value) holds = false;
      if (holds) current = value;
    }
    return current;
  });
};

/**
 * A new period starts when the game clock jumps up by more than a minute and
 * the next readings carry on from the new value, so one misread digit doesn't
 * start a period. Some bugs also run that clock as a pregame countdown or a
 * break timer, so a stretch between jumps where neither score moves is a
 * break, with no period.
 */
const inferPeriods = (rows: Sample[], firstPeriod: number, scores: Array<{ home: number | null; away: number | null }>): (number | null)[] => {
  const clocks = rows.map((r, i) => ({ i, c: r.clock })).filter((x): x is { i: number; c: number } => x.c !== null);
  if (clocks.length === 0) return rows.map(() => null);
  const startsAt = new Set<number>();
  let last = clocks[0].c;
  for (let k = 1; k < clocks.length; k++) {
    const { i, c } = clocks[k];
    if (c - last > PERIOD_JUMP_SECONDS) {
      const next = clocks.slice(k + 1, k + 3);
      if (next.length === 2 && next.every(n => n.c <= c && c - n.c <= 5)) {
        startsAt.add(i);
        last = c;
      }
      continue;
    }
    last = c;
  }
  const starts = [0, ...[...startsAt].sort((x, y) => x - y), rows.length];
  const out: (number | null)[] = new Array(rows.length).fill(null);
  let period = firstPeriod;
  for (let k = 0; k + 1 < starts.length; k++) {
    const seen = scores.slice(starts[k], starts[k + 1]).filter(s => s.home !== null && s.away !== null);
    const first = seen[0], last = seen[seen.length - 1];
    if (!first || (first.home === last.home && first.away === last.away)) continue;
    out.fill(period++, starts[k], starts[k + 1]);
  }
  return out;
};

const mode = (values: number[]): number | null => {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: number | null = null, n = 0;
  for (const [v, c] of counts) if (c > n || (c === n && best !== null && v > best)) [best, n] = [v, c];
  return best;
};

interface Reset { video: number; t: number; i: number; full: boolean; value: number }

const lastReset = (resets: Reset[], match: (x: Reset) => boolean): Reset | null => {
  for (let k = resets.length - 1; k >= 0; k--) if (match(resets[k])) return resets[k];
  return null;
};

export function buildTimeline(samples: Sample[], options: { firstPeriod: number }): Timeline {
  const sorted = [...samples].sort((a, b) => a.video - b.video || a.t - b.t);
  const homeS = stabilise(sorted, "home");
  const awayS = stabilise(sorted, "away");
  const period = inferPeriods(sorted, options.firstPeriod, sorted.map((_, i) => ({ home: homeS[i], away: awayS[i] })));
  const rows: Row[] = sorted.map((r, i) => ({ ...r, homeS: homeS[i], awayS: awayS[i], period: period[i] }));
  const hasClock = rows.some(r => r.clock !== null);
  const hasShot = rows.some(r => r.shot !== null);

  // Shot-clock rises: the new value holds on the next reading. A digit the
  // coach never taught leaves a sample unread (23 right after a reset to 24),
  // so look up to 1.5 s either side.
  const nearShot = (i: number, step: number): number | null => {
    for (let j = i + step, n = 0; n < 3 && j >= 0 && j < rows.length && rows[j].video === rows[i].video; j += step, n++) {
      if (rows[j].shot !== null) return rows[j].shot;
    }
    return null;
  };
  const rises: { i: number; value: number }[] = [];
  for (let i = 1; i < rows.length; i++) {
    const s1 = rows[i].shot;
    if (s1 === null || rows[i - 1].shot === s1) continue;
    const s0 = nearShot(i, -1);
    const next = i + 1 < rows.length && rows[i + 1].video === rows[i].video ? nearShot(i, 1) : s1;
    if (s0 !== null && next !== null && s1 - s0 >= 3 && next <= s1 && s1 - next <= 2) rises.push({ i, value: s1 });
  }
  const full = mode(rises.map(r => r.value).filter(v => v >= 20)) ?? 24;
  const resets: Reset[] = [];
  for (const { i, value } of rises) {
    if (value >= full - 4) resets.push({ video: rows[i].video, t: rows[i].t, i, full: true, value: full });
    else if (value >= 10) resets.push({ video: rows[i].video, t: rows[i].t, i, full: false, value });
  }

  // Score changes, with steps of one basket typed in one by one merged.
  // `i` is the first step, which is closest to the basket; `scoreI` the last.
  interface Change { i: number; scoreI: number; team: Team; pts: number }
  const changes: Change[] = [];
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1], r = rows[i];
    if (r.video !== p.video) continue;
    for (const team of ["home", "away"] as const) {
      const before = team === "home" ? p.homeS : p.awayS;
      const after = team === "home" ? r.homeS : r.awayS;
      if (before !== null && after !== null && after > before && after - before <= MAX_STEP) {
        changes.push({ i, scoreI: i, team, pts: after - before });
      }
      // A correction takes the points back off the team's latest baskets.
      let back = before !== null && after !== null && after < before ? before - after : 0;
      for (let k = changes.length - 1; k >= 0 && back > 0; k--) {
        if (changes[k].team !== team) continue;
        const taken = Math.min(back, changes[k].pts);
        changes[k].pts -= taken;
        back -= taken;
        if (changes[k].pts === 0) changes.splice(k, 1);
      }
    }
  }
  const merged: Change[] = [];
  for (const c of changes) {
    const last = merged[merged.length - 1];
    const a = last ? rows[last.scoreI] : null, b = rows[c.i];
    if (last && a && hasClock && last.team === c.team && a.video === b.video && b.t - a.t <= STEP_MERGE_SECONDS
        && a.clock !== null && b.clock !== null && b.clock < a.clock) {
      last.pts += c.pts;
      last.scoreI = c.i;
      continue;
    }
    merged.push({ ...c });
  }

  const plays: Play[] = merged.map(c => {
    const r = rows[c.i];
    // The bug is updated a second or more after the ball goes in, and the
    // table often resets the shot clock for the make before that. So the shot
    // clock that counts is the one just before such a reset, or else the last
    // one read before the score changed. A reset for a make holds still until
    // the inbound; a fast break scored right after a reset has it running.
    const held = (x: Reset) => {
      for (let j = x.i; j <= c.i; j++) if (rows[j].shot !== null && rows[j].shot! < x.value - 1) return false;
      return true;
    };
    const madeReset = lastReset(resets, x => x.video === r.video && x.i <= c.i && r.t - x.t <= MADE_RESET_SECONDS && held(x));
    const before = madeReset ? madeReset.i : c.i;
    let shotLeft: number | null = null;
    for (let j = before - 1; j > Math.max(before - 6, -1); j--) {
      if (rows[j].video !== r.video) break;
      if (rows[j].shot !== null) {
        shotLeft = rows[j].shot;
        break;
      }
    }
    let stopped = false;
    if (hasClock && r.clock !== null) {
      stopped = true;
      for (let j = Math.max(c.i - 20, 0); j <= Math.min(c.i + 10, rows.length - 1); j++) {
        if (rows[j].video !== r.video || rows[j].clock !== r.clock) stopped = false;
      }
    }
    const kind: Play["kind"] = c.pts === 1 || (c.pts === 2 && stopped) ? "FT" : c.pts === 2 ? "2PT" : "3PT";
    let phase: Phase | null = null;
    if (kind !== "FT" && hasShot && shotLeft !== null) {
      const reset = lastReset(resets, x => x.video === r.video && x.i < before);
      const partial = reset !== null && !reset.full;
      const used = (reset ? reset.value : full) - shotLeft;
      phase = partial ? "second chance"
        : used <= TRANSITION_SECONDS ? "transition"
        : shotLeft <= LATE_CLOCK_SECONDS ? "late clock"
        : "half court";
    }
    return {
      video: r.video, t: r.t, team: c.team, pts: c.pts, kind,
      period: r.period, clock: r.clock, shotLeft, phase, home: rows[c.scoreI].homeS ?? 0, away: rows[c.scoreI].awayS ?? 0,
    };
  });

  const periods: Timeline["periods"] = [];
  for (const r of rows) {
    if (r.period === null) continue;
    const last = periods[periods.length - 1];
    const home = r.homeS ?? 0, away = r.awayS ?? 0;
    if (last && last.period === r.period) [last.home, last.away] = [home, away];
    else periods.push({ period: r.period, home, away });
  }
  const end = rows[rows.length - 1];

  return {
    plays,
    periods,
    final: { home: end?.homeS ?? 0, away: end?.awayS ?? 0 },
    possessions: hasShot ? countPossessions(rows, resets, plays) : null,
    runs: findRuns(plays),
    stateAt: (video, t) => stateAt(rows, video, t),
  };
}

/**
 * A possession starts at each full reset; its team is whoever scored in it,
 * alternating otherwise. A basket counts at the reset the table made for it,
 * which comes before the bug shows the points, so it stays in its own team's
 * possession.
 */
const countPossessions = (rows: Row[], resets: Reset[], plays: Play[]) => {
  const count = { home: 0, away: 0 };
  const scoredAt = plays.map(p => {
    if (p.kind === "FT") return p.t;
    const made = lastReset(resets, x => x.full && x.video === p.video && x.t <= p.t && p.t - x.t <= MADE_RESET_SECONDS);
    return made ? made.t - 0.25 : p.t;
  });
  const videos = [...new Set(rows.map(r => r.video))];
  for (const video of videos) {
    const own = rows.filter(r => r.video === video);
    const starts = [own[0].t, ...resets.filter(r => r.video === video && r.full).map(r => r.t)];
    const teams: (Team | null)[] = starts.map((s, k) => {
      const e = k + 1 < starts.length ? starts[k + 1] : Infinity;
      const pts = { home: 0, away: 0 };
      plays.forEach((p, k) => {
        if (p.video === video && scoredAt[k] >= s && scoredAt[k] < e) pts[p.team] += p.pts;
      });
      return pts.home > pts.away ? "home" : pts.away > pts.home ? "away" : null;
    });
    const first = teams.findIndex(t => t !== null);
    if (first < 0) continue;
    const other = (t: Team): Team => (t === "home" ? "away" : "home");
    for (let k = first + 1; k < teams.length; k++) teams[k] ??= other(teams[k - 1] as Team);
    for (let k = first - 1; k >= 0; k--) teams[k] = other(teams[k + 1] as Team);
    for (const t of teams) if (t) count[t]++;
  }
  return count;
};

/** Seven or more points in a row by one team. */
const findRuns = (plays: Play[]): Run[] => {
  const runs: Run[] = [];
  let start = 0;
  for (let k = 1; k <= plays.length; k++) {
    if (k < plays.length && plays[k].team === plays[start].team) continue;
    const points = plays.slice(start, k).reduce((n, p) => n + p.pts, 0);
    if (points >= 7) runs.push({ team: plays[start].team, points, from: plays[start], to: plays[k - 1] });
    start = k;
  }
  return runs;
};

const stateAt = (rows: Row[], video: number, t: number) => {
  let lo = 0, hi = rows.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const r = rows[mid];
    if (r.video < video || (r.video === video && r.t <= t)) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (found < 0 || rows[found].video !== video) return null;
  let clock: number | null = null;
  for (let j = found; j > found - 6 && j >= 0 && rows[j].video === video; j--) {
    if (rows[j].clock !== null) {
      clock = rows[j].clock;
      break;
    }
  }
  return { period: rows[found].period, clock };
};

/** A clip for every play: from 9 s before the bug changed to 1.5 s after. */
export function draftClips(plays: Play[], options: { includeFreeThrows: boolean; durations?: (number | null)[] }): DraftClip[] {
  return plays
    .filter(p => options.includeFreeThrows || p.kind !== "FT")
    .map(p => {
      const duration = options.durations?.[p.video] ?? Infinity;
      return { video: p.video, start: Math.max(0, p.t - CLIP_BEFORE), end: Math.min(duration, p.t + CLIP_AFTER), play: p };
    })
    .filter(d => d.end > d.start);
}

export function periodLabel(period: number, periods: Periods): string {
  const regulation = periods === "quarters" ? 4 : 2;
  if (period > regulation) return period === regulation + 1 ? "OT" : `OT${period - regulation}`;
  return `${periods === "quarters" ? "Q" : "H"}${period}`;
}

/** The clip's quarter field, which only knows quarters. */
export function quarterValue(period: number | null, periods: Periods): Quarter | null {
  if (period === null || periods !== "quarters" || period < 1) return null;
  return period > 4 ? "OT" : (`Q${period}` as Quarter);
}
