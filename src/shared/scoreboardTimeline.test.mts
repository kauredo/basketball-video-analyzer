import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { type Sample, buildTimeline, draftClips, periodLabel, quarterValue } from "./scoreboardTimeline.ts";

// The whole of CDC/AAUBI 73-70 CN Natação (29 Nov 2026, five videos) as Apple
// Vision read its score bug, and the 43 field goals confirmed on the video.
const dir = new URL("./fixtures/scoreboard/", import.meta.url);
const num = (s: string) => (s === "" ? null : Number(s));
const game: Sample[] = gunzipSync(readFileSync(new URL("game-states.csv.gz", dir)))
  .toString("utf8").trim().split("\n").slice(1)
  .map(line => {
    const [video, t, home, away, clock, shot] = line.split(",");
    return { video: Number(video), t: Number(t), home: num(home), away: num(away), clock: num(clock), shot: num(shot) };
  });
const fieldGoals = JSON.parse(readFileSync(new URL("game-field-goals.json", dir), "utf8")) as
  Array<{ video: number; t: number; team: "home" | "away"; pts: number }>;

test("the real game ends 73-70 with the right score after every quarter", () => {
  const timeline = buildTimeline(game, { firstPeriod: 1 });
  assert.deepEqual(timeline.final, { home: 73, away: 70 });
  assert.deepEqual(timeline.periods, [
    { period: 1, home: 17, away: 21 },
    { period: 2, home: 37, away: 29 },
    { period: 3, home: 54, away: 54 },
    { period: 4, home: 73, away: 70 },
  ]);
});

test("every field goal confirmed on the video is a play with its team and value", () => {
  const { plays } = buildTimeline(game, { firstPeriod: 1 });
  const missing = fieldGoals.filter(fg => !plays.some(p =>
    p.kind !== "FT" && p.video === fg.video && Math.abs(p.t - fg.t) <= 2 && p.team === fg.team && p.pts === fg.pts));
  assert.deepEqual(missing, []);
  const drafts = draftClips(plays, { includeFreeThrows: false });
  assert.ok(drafts.length >= 43 && drafts.length <= 47, `${drafts.length} drafts`);
});

test("the real game has phases, possessions and runs", () => {
  const timeline = buildTimeline(game, { firstPeriod: 1 });
  const phases = new Set(timeline.plays.map(p => p.phase));
  for (const phase of ["transition", "half court", "late clock", "second chance"]) assert.ok(phases.has(phase as never), phase);
  assert.ok(timeline.possessions && timeline.possessions.home > 60 && timeline.possessions.away > 60);
  assert.ok(timeline.runs.some(r => r.team === "away" && r.points === 11), "Natação's 11-0 in Q3");
});

test("stateAt gives the period and game clock at a moment of the video", () => {
  const timeline = buildTimeline(game, { firstPeriod: 1 });
  const sample = game.find(s => s.video === 3 && s.clock !== null && s.clock < 400)!;
  assert.deepEqual(timeline.stateAt(3, sample.t + 0.2), { period: 3, clock: sample.clock });
  assert.equal(timeline.stateAt(9, 10), null);
});

// Synthetic games, 2 samples a second. Each segment sets what the bug shows
// at its start; the clock and shot clock then run unless `stopped`.
type Segment = Partial<Omit<Sample, "video" | "t">> & { secs: number; stopped?: boolean };
const synth = (segments: Segment[]): Sample[] => {
  const out: Sample[] = [];
  let home = 0, away = 0, clock = 600, shot = 24;
  for (const { secs, stopped, ...shown } of segments) {
    home = shown.home ?? home;
    away = shown.away ?? away;
    clock = shown.clock ?? clock;
    shot = shown.shot ?? shot;
    for (let k = 0; k < secs * 2; k++) {
      out.push({ video: 0, t: out.length / 2, home, away, clock: Math.ceil(clock), shot: Math.ceil(shot) });
      if (!stopped) {
        clock = Math.max(0, clock - 0.5);
        shot = Math.max(0, shot - 0.5);
      }
    }
  }
  return out;
};

test("without a shot clock, plays have no phase and possessions aren't counted", () => {
  const samples = synth([{ secs: 10 }, { secs: 10, home: 2 }, { secs: 10, away: 3 }]).map(s => ({ ...s, shot: null }));
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.plays.map(p => [p.team, p.kind, p.phase]), [["home", "2PT", null], ["away", "3PT", null]]);
  assert.equal(timeline.possessions, null);
});

test("without a game clock, there is no period and steps are never merged", () => {
  const samples = synth([{ secs: 10 }, { secs: 3, home: 1 }, { secs: 10, home: 2 }]).map(s => ({ ...s, clock: null }));
  // Without a clock a +1 is a free throw and nothing is merged into a basket.
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.plays.map(p => [p.kind, p.period]), [["FT", null], ["FT", null]]);
});

test("a 30 s shot clock with a 20 s reset tags a second chance", () => {
  const samples = synth([
    { secs: 10, clock: 1200, shot: 30 },
    { secs: 15, shot: 30 },      // a full reset the rule learns 30 from
    { secs: 6, shot: 20 },       // offensive rebound
    { secs: 5, home: 2 },        // putback
    { secs: 4, shot: 30 },       // the other team brings it up
    { secs: 10, away: 2 },
  ]);
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.plays.map(p => [p.team, p.phase]), [["home", "second chance"], ["away", "transition"]]);
});

test("a game in halves is labelled H1, H2 and leaves the quarter empty", () => {
  const samples = synth([{ secs: 10, clock: 1200 }, { secs: 10, home: 2 }, { secs: 10, clock: 5 }, { secs: 10, clock: 1200, stopped: true }, { secs: 10, away: 2 }]);
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.periods.map(p => periodLabel(p.period, "halves")), ["H1", "H2"]);
  assert.equal(quarterValue(2, "halves"), null);
  assert.equal(quarterValue(5, "quarters"), "OT");
  assert.equal(periodLabel(6, "quarters"), "OT2");
});

test("a single misread clock doesn't start a period", () => {
  const samples = synth([{ secs: 10, clock: 300 }, { secs: 10, home: 2 }]);
  samples[6] = { ...samples[6], clock: 480 };
  assert.equal(buildTimeline(samples, { firstPeriod: 2 }).periods.length, 1);
});

test("draft clips start 9 s before and end 1.5 s after, inside the video", () => {
  const samples = synth([{ secs: 4 }, { secs: 10, home: 2 }]);
  // The basket shows at t = 4: the clip starts at 0, not -5, and ends at 5.5.
  const [draft] = draftClips(buildTimeline(samples, { firstPeriod: 1 }).plays, { includeFreeThrows: false, durations: [6] });
  assert.equal(draft.start, 0);
  assert.equal(draft.end, 5.5);
});

test("the shot clock reset for the make doesn't count as the time left", () => {
  const samples = synth([
    { secs: 30, clock: 600, shot: 24 },   // 24 s of possession run down to about 0
    { secs: 2, shot: 24, stopped: true }, // the table resets it for the make
    { secs: 10, home: 2, stopped: true }, // then the bug shows the basket
  ]);
  const [play] = buildTimeline(samples, { firstPeriod: 1 }).plays;
  assert.ok(play.shotLeft !== null && play.shotLeft <= 1, `shotLeft ${play.shotLeft}`);
  assert.equal(play.phase, "late clock");
});

test("a score misread for one sample, or read lower, is ignored", () => {
  const samples = synth([{ secs: 10, home: 17 }, { secs: 10 }]);
  samples[5] = { ...samples[5], home: 71 };
  samples[12] = { ...samples[12], home: 11 };
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.equal(timeline.plays.length, 0);
  assert.deepEqual(timeline.final, { home: 17, away: 0 });
});

test("a score misread higher than a basket for a moment doesn't stick", () => {
  // The real game read 66 as 76 for three samples late in Q4, and finished 76-70.
  const samples = synth([{ secs: 10, home: 66 }, { secs: 1.5, home: 76 }, { secs: 10, home: 66 }, { secs: 10, home: 68 }]);
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.plays.map(p => p.kind), ["2PT"]);
  assert.deepEqual(timeline.final, { home: 68, away: 0 });
});

test("a jump that holds, like the bug coming back later in the game, is taken", () => {
  const timeline = buildTimeline(synth([{ secs: 10, home: 20 }, { secs: 10, home: 31 }]), { firstPeriod: 1 });
  assert.equal(timeline.plays.length, 0);
  assert.deepEqual(timeline.final, { home: 31, away: 0 });
});

test("two points with the clock stopped are free throws; typed in steps while it runs, one basket", () => {
  // The clock stops at the foul, well before the free throws go in.
  const stopped = synth([{ secs: 20 }, { secs: 15, stopped: true }, { secs: 15, home: 2, stopped: true }]);
  assert.deepEqual(buildTimeline(stopped, { firstPeriod: 1 }).plays.map(p => [p.kind, p.pts]), [["FT", 2]]);
  const steps = synth([{ secs: 20 }, { secs: 3, home: 2 }, { secs: 10, home: 3 }]);
  assert.deepEqual(buildTimeline(steps, { firstPeriod: 1 }).plays.map(p => [p.kind, p.pts]), [["3PT", 3]]);
  const apart = synth([{ secs: 20 }, { secs: 10, home: 1 }, { secs: 10, home: 2 }]);
  assert.deepEqual(buildTimeline(apart, { firstPeriod: 1 }).plays.map(p => p.kind), ["FT", "FT"]);
});

test("a fast break scored while the shot clock runs is transition, with its time left", () => {
  const samples = synth([
    { secs: 15, clock: 600, shot: 24 },
    { secs: 6, shot: 24 },        // defensive rebound, new possession
    { secs: 10, home: 2 },        // layup with about 18 s left
  ]);
  const [play] = buildTimeline(samples, { firstPeriod: 1 }).plays;
  assert.equal(play.phase, "transition");
  assert.ok(play.shotLeft !== null && play.shotLeft >= 17 && play.shotLeft <= 19, `shotLeft ${play.shotLeft}`);
});

test("a run is seven or more unanswered points, including one that ends the game", () => {
  const samples = synth([
    { secs: 12 }, { secs: 12, home: 2 }, { secs: 12, home: 4 }, { secs: 12, home: 6 },
    { secs: 12, away: 2 },
    { secs: 12, home: 9 }, { secs: 12, home: 11 }, { secs: 12, home: 14 },
  ]);
  const { runs } = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(runs.map(r => [r.team, r.points]), [["home", 8]]);
  assert.equal(runs[0].to.home, 14);
});

test("the first score the bug shows, and a later recording's start, are not plays", () => {
  const first = synth([{ secs: 10, home: 34, away: 30 }, { secs: 10, home: 36 }]);
  const second = synth([{ secs: 10, home: 50 }]).map(s => ({ ...s, video: 1, home: 58, away: 30 }));
  const { plays, final } = buildTimeline([...first, ...second], { firstPeriod: 3 });
  assert.deepEqual(plays.map(p => [p.team, p.pts]), [["home", 2]]);
  assert.deepEqual(final, { home: 58, away: 30 });
});

test("a countdown before the game and a break timer between quarters aren't periods", () => {
  // Some bugs run the game clock as a pregame countdown and a break timer, so it
  // jumps up at each of those as it does at the start of a quarter.
  const samples = synth([
    { secs: 30, clock: 30 }, // pregame countdown
    { secs: 40, clock: 100 }, { secs: 60, home: 2 }, // Q1
    { secs: 90, clock: 90 }, // break
    { secs: 40, clock: 100 }, { secs: 60, away: 3 }, // Q2
  ]);
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.periods, [{ period: 1, home: 2, away: 0 }, { period: 2, home: 2, away: 3 }]);
  assert.deepEqual(timeline.plays.map(p => p.period), [1, 2]);
  assert.equal(timeline.stateAt(0, 10)?.period, null);
});

test("a score the table tests before the game and takes back isn't a basket", () => {
  // The second game's bug showed 2-0 for 15 s before tip-off, then 0-0 again.
  const samples = synth([{ secs: 20 }, { secs: 15, home: 2 }, { secs: 20, home: 0 }, { secs: 20, home: 2 }, { secs: 10 }]);
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.plays.map(p => [p.t, p.team, p.kind]), [[55, "home", "2PT"]]);
  assert.deepEqual(timeline.final, { home: 2, away: 0 });
});

test("a three the table corrects to a two is a two", () => {
  const samples = synth([{ secs: 20, away: 10 }, { secs: 15, away: 13 }, { secs: 20, away: 12 }]);
  const timeline = buildTimeline(samples, { firstPeriod: 1 });
  assert.deepEqual(timeline.plays.map(p => [p.t, p.kind]), [[20, "2PT"]]);
  assert.deepEqual(timeline.final, { home: 0, away: 12 });
});

test("a shot clock digit left untaught doesn't hide the resets", () => {
  // On the second game 23 read as nothing (no 3 taught), and so did the frame
  // the shot clock changed in: 12, nothing, 24, 24, nothing, nothing, 22.
  const samples = synth([
    { secs: 10, home: 0 }, { secs: 12, home: 2, shot: 24 }, { secs: 12, away: 2, shot: 24 }, { secs: 12, home: 4, shot: 24 }, { secs: 5 },
  ]);
  const counted = buildTimeline(samples, { firstPeriod: 1 }).possessions;
  const blind = samples.map((s, i) => (s.shot === 23 || (i > 0 && s.shot === 24 && samples[i - 1].shot! < 24) ? { ...s, shot: null } : s));
  assert.deepEqual(buildTimeline(blind, { firstPeriod: 1 }).possessions, counted);
  assert.ok(counted && counted.home + counted.away >= 3);
});
