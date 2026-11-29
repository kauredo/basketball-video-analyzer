import assert from "node:assert/strict";
import { test } from "node:test";
import { liveDuration, markedRegion, markPhase } from "./marking.ts";

test("markPhase follows the marks", () => {
  assert.equal(markPhase(null, null), "idle");
  assert.equal(markPhase(10, null), "marking");
  assert.equal(markPhase(10, 20), "marked");
});

test("Out without In is idle", () => {
  assert.equal(markPhase(null, 20), "idle");
  assert.equal(liveDuration(null, 20, 30), null);
  assert.equal(markedRegion(null, 20, 30), null);
});

test("Mark In at 0 counts as set", () => {
  assert.equal(markPhase(0, null), "marking");
  assert.equal(liveDuration(0, null, 4), 4);
});

test("while marking, the duration runs to the playhead", () => {
  assert.equal(liveDuration(2162, null, 2180), 18);
  assert.deepEqual(markedRegion(2162, null, 2180), { start: 2162, end: 2180 });
});

test("playhead before Mark In gives 0 and an empty region", () => {
  assert.equal(liveDuration(2162, null, 2100), 0);
  assert.deepEqual(markedRegion(2162, null, 2100), { start: 2162, end: 2162 });
});

test("once marked, the playhead no longer matters", () => {
  assert.equal(liveDuration(2162, 2180, 3000), 18);
  assert.deepEqual(markedRegion(2162, 2180, 3000), { start: 2162, end: 2180 });
});

test("idle has no duration and no region", () => {
  assert.equal(liveDuration(null, null, 50), null);
  assert.equal(markedRegion(null, null, 50), null);
});
