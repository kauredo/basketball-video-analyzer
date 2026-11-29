import assert from "node:assert/strict";
import { test } from "node:test";
import { nextMenuIndex } from "./menuKeys.ts";

test("up and down move one item and wrap at both ends", () => {
  assert.equal(nextMenuIndex("ArrowDown", 0, 3), 1);
  assert.equal(nextMenuIndex("ArrowDown", 2, 3), 0);
  assert.equal(nextMenuIndex("ArrowUp", 1, 3), 0);
  assert.equal(nextMenuIndex("ArrowUp", 0, 3), 2);
});

test("Home and End jump to the first and last item", () => {
  assert.equal(nextMenuIndex("Home", 2, 4), 0);
  assert.equal(nextMenuIndex("End", 0, 4), 3);
});

test("with focus on no item, down takes the first and up the last", () => {
  assert.equal(nextMenuIndex("ArrowDown", -1, 3), 0);
  assert.equal(nextMenuIndex("ArrowUp", -1, 3), 2);
});

test("an empty menu has nothing to focus", () => {
  for (const key of ["ArrowDown", "ArrowUp", "Home", "End"]) assert.equal(nextMenuIndex(key, -1, 0), null);
});

test("any other key is not a menu key", () => {
  assert.equal(nextMenuIndex("Enter", 1, 3), null);
  assert.equal(nextMenuIndex("a", 1, 3), null);
});
