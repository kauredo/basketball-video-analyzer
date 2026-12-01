import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultClipTitle } from "./clipTitle.ts";

test("the game clock replaces the video time when the scoreboard was read", () => {
  assert.equal(defaultClipTitle({ quarter: "Q3", time: 1234, gameClock: 415, categoryNames: "3PT" }), "Q3_6:55_3PT");
  assert.equal(defaultClipTitle({ quarter: "Q3", time: 1234, gameClock: null, categoryNames: "3PT" }), "Q3_20:34_3PT");
});

test("no quarter, no time", () => {
  assert.equal(defaultClipTitle({ quarter: null, time: 65, gameClock: null, categoryNames: "Drive" }), "01:05_Drive");
  assert.equal(defaultClipTitle({ quarter: null, time: null, gameClock: null, categoryNames: "Drive" }), "00:00_Drive");
});
