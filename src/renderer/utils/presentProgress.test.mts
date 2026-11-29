import assert from "node:assert/strict";
import { test } from "node:test";
import { IDLE_MS, progressSegments, segmentGapPx } from "./presentProgress.ts";

test("marks clips before the current one played and after it upcoming", () => {
  const segments = progressSegments(10, 3, 0.42);
  assert.equal(segments.length, 10);
  assert.deepEqual(segments.slice(0, 3).map(s => s.state), ["played", "played", "played"]);
  assert.deepEqual(segments[3], { state: "current", fill: 0.42 });
  assert.ok(segments.slice(4).every(s => s.state === "upcoming" && s.fill === 0));
  assert.ok(segments.slice(0, 3).every(s => s.fill === 1));
});

test("handles the first and the last clip", () => {
  const first = progressSegments(5, 0, 0.5);
  assert.deepEqual(first[0], { state: "current", fill: 0.5 });
  assert.ok(first.slice(1).every(s => s.state === "upcoming"));
  const last = progressSegments(5, 4, 1);
  assert.ok(last.slice(0, 4).every(s => s.state === "played"));
  assert.deepEqual(last[4], { state: "current", fill: 1 });
});

test("clamps the playback fraction and treats NaN as the start", () => {
  assert.equal(progressSegments(3, 1, NaN)[1].fill, 0);
  assert.equal(progressSegments(3, 1, -0.2)[1].fill, 0);
  assert.equal(progressSegments(3, 1, 1.7)[1].fill, 1);
});

test("returns no segments for an empty playlist", () => {
  assert.deepEqual(progressSegments(0, 0, 0.5), []);
});

test("keeps 8px gaps up to 30 clips and narrows them above", () => {
  assert.equal(segmentGapPx(10), 8);
  assert.equal(segmentGapPx(30), 8);
  assert.equal(segmentGapPx(31), 2);
});

test("hides the controls after three seconds", () => {
  assert.equal(IDLE_MS, 3000);
});
