import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldBoxes, normBoxError, unionRegion } from "./scoreboardLayout.ts";

const boxes = {
  home: { x: 778 / 1920, y: 986 / 1080, w: 77 / 1920, h: 60 / 1080 },
  shot: { x: 1300 / 1920, y: 986 / 1080, w: 64 / 1920, h: 60 / 1080 },
};

test("the union crop holds every box, padded, with even sides", () => {
  const region = unionRegion(boxes, 1920, 1080);
  assert.deepEqual(region, { x: 774, y: 982, w: 594, h: 68 });
  const inside = fieldBoxes(boxes, region!, 1920, 1080);
  assert.deepEqual(inside.home, { x: 4, y: 4, w: 77, h: 60 });
  assert.deepEqual(inside.shot, { x: 526, y: 4, w: 64, h: 60 });
});

test("the same boxes fit a smaller copy of the video", () => {
  const region = unionRegion(boxes, 1280, 720)!;
  const inside = fieldBoxes(boxes, region, 1280, 720);
  assert.ok(inside.shot!.x + inside.shot!.w <= region.w);
  assert.equal(region.w % 2, 0);
  assert.equal(region.h % 2, 0);
});

test("a box at the frame's edge is clamped inside it", () => {
  const region = unionRegion({ home: { x: 0.9, y: 0.95, w: 0.1, h: 0.05 } }, 1920, 1080)!;
  assert.ok(region.x + region.w <= 1920 && region.y + region.h <= 1080);
});

test("no boxes, no region", () => {
  assert.equal(unionRegion({}, 1920, 1080), null);
});

test("boxes from the renderer must be fractions of the frame", () => {
  assert.equal(normBoxError(boxes.home), null);
  assert.equal(normBoxError({ x: 0.5, y: 0.5, w: 0.6, h: 0.1 }), "ERROR_SCOREBOARD_BOX");
  assert.equal(normBoxError({ x: -0.1, y: 0, w: 0.1, h: 0.1 }), "ERROR_SCOREBOARD_BOX");
  assert.equal(normBoxError({ x: 0, y: 0, w: 0, h: 0.1 }), "ERROR_SCOREBOARD_BOX");
  assert.equal(normBoxError({ x: "0", y: 0, w: 0.1, h: 0.1 }), "ERROR_SCOREBOARD_BOX");
  assert.equal(normBoxError(null), "ERROR_SCOREBOARD_BOX");
});
