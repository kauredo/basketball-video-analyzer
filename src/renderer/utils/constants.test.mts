import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIP_STATUSES, STATUS_GLYPH, statusLabelKey } from "./constants.ts";

test("every control lists the statuses as Keep, Review, Discard", () => {
  assert.deepEqual(CLIP_STATUSES, ["keep", "review", "cut"]);
});

test("every status has a glyph of its own", () => {
  const glyphs = CLIP_STATUSES.map(status => STATUS_GLYPH[status]);
  for (const glyph of glyphs) assert.ok(glyph);
  assert.equal(new Set(glyphs).size, CLIP_STATUSES.length);
});

test("a status label key is the capitalised status under the table keys", () => {
  assert.equal(statusLabelKey("cut"), "app.clips.table.statusCut");
});
