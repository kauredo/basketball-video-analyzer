import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTO_DISMISS_MS, dismissDelay, exitDelay } from "./toast.ts";

test("an error stays until the coach closes it", () => {
  assert.equal(dismissDelay("error"), null);
});

test("success, warning and info leave after four seconds", () => {
  assert.equal(AUTO_DISMISS_MS, 4000);
  for (const type of ["success", "warning", "info"] as const) assert.equal(dismissDelay(type), 4000);
});

test("a caller's duration overrides the default, for errors too", () => {
  assert.equal(dismissDelay("success", 8000), 8000);
  assert.equal(dismissDelay("error", 6000), 6000);
});

test("a duration of 0 keeps the toast up", () => {
  assert.equal(dismissDelay("success", 0), null);
  assert.equal(dismissDelay("error", 0), null);
});

test("reduced motion removes the toast without waiting for the exit animation", () => {
  assert.equal(exitDelay(true), 0);
  assert.ok(exitDelay(false) > 0);
});
