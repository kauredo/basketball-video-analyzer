import assert from "node:assert/strict";
import { test } from "node:test";
import type { Play } from "../../shared/scoreboardTimeline.ts";
import { alreadyCut, categoryPlan, draftTags, draftTitle, gameFrom, nextColours, samplesFrom } from "./scoreboardDrafts.ts";

const play: Play = {
  video: 0, t: 100, team: "home", pts: 3, kind: "3PT", period: 3, clock: 415, shotLeft: 2,
  phase: "late clock", home: 40, away: 38,
};
const teams = { home: "CDC/AAUBI", away: "CN Natação" };

test("a draft's title names the period, game clock, team and value", () => {
  assert.equal(draftTitle(play, "quarters", teams), "Q3 6:55 CDC/AAUBI 3PT");
  assert.equal(draftTitle({ ...play, period: 2 }, "halves", teams), "H2 6:55 CDC/AAUBI 3PT");
  assert.equal(draftTitle({ ...play, period: null, clock: null, team: "away", kind: "FT" }, "quarters", teams), "CN Natação FT");
});

test("tags: the team, then how the possession went, then 3PT", () => {
  assert.deepEqual(draftTags(play), [{ team: "home" }, { phase: "late clock" }, "3PT"]);
  assert.deepEqual(draftTags({ ...play, kind: "2PT", phase: null }), [{ team: "home" }]);
  assert.deepEqual(draftTags({ ...play, kind: "FT", phase: null }), [{ team: "home" }, "FT"]);
});

test("readings become samples in project video order", () => {
  const samples = samplesFrom([7, 3], { 3: [[0, 1, 2, 600, 24]], 7: [[0.5, 0, 0, null, null]] });
  assert.deepEqual(samples, [
    { video: 0, t: 0.5, home: 0, away: 0, clock: null, shot: null },
    { video: 1, t: 0, home: 1, away: 2, clock: 600, shot: 24 },
  ]);
});

test("a draft covered by an existing clip counts as cut", () => {
  const draft = { video: 0, start: 91, end: 101.5, play };
  assert.equal(alreadyCut(draft, [{ start_time: 90, end_time: 100 }]), true);
  assert.equal(alreadyCut(draft, [{ start_time: 99, end_time: 110 }]), false);
  assert.equal(alreadyCut(draft, []), false);
});

test("new categories take the colours the project doesn't use yet", () => {
  assert.deepEqual(nextColours(["#A", "#B", "#C"], ["#a"], 3), ["#B", "#C", "#B"]);
  assert.deepEqual(nextColours(["#A"], ["#A"], 2), ["#A", "#A"]);
});

test("existing top-level categories are reused; the rest are created once each", () => {
  const plan = categoryPlan(
    ["CDC/AAUBI basket", "Transition", " transition ", "3PT"],
    [{ id: 1, name: "Transition", color: "#A" }, { id: 2, name: "3PT", color: "#B", parent_id: 9 }],
    ["#A", "#C", "#D"],
  );
  assert.deepEqual([...plan.existing], [["transition", 1]]);
  assert.deepEqual(plan.create, [{ name: "CDC/AAUBI basket", color: "#C" }, { name: "3PT", color: "#D" }]);
});

test("no swatches, no colours; no layout, no game", () => {
  assert.deepEqual(nextColours([], [], 2), []);
  assert.equal(gameFrom([1], { layout: null, readings: {} }), null);
});

test("an exact half overlap doesn't count as cut", () => {
  const draft = { video: 0, start: 0, end: 10, play };
  assert.equal(alreadyCut(draft, [{ start_time: 5, end_time: 20 }]), false);
});
