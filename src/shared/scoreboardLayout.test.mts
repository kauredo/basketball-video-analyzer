import assert from "node:assert/strict";
import { test } from "node:test";
import { boxesCentre, cleanLayout, fieldBoxes, layoutError, normBoxError, unionRegion } from "./scoreboardLayout.ts";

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

const layout = {
  version: 1,
  boxes: { home: { x: 0.1, y: 0.9, w: 0.05, h: 0.05 }, away: { x: 0.3, y: 0.9, w: 0.05, h: 0.05 } },
  teams: { home: "Home", away: "Away" },
  periods: "quarters",
  firstPeriod: 1,
  templates: { home: [{ label: "7", aspect: 0.6, bitmap: new Array(216).fill(0.5) }] },
};

test("a layout from the renderer is checked field by field", () => {
  assert.equal(layoutError(layout), null);
  assert.equal(layoutError({ ...layout, boxes: { home: layout.boxes.home } }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, boxes: { ...layout.boxes, score: layout.boxes.home } }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, boxes: { ...layout.boxes, shot: { x: 2, y: 0, w: 0.1, h: 0.1 } } }), "ERROR_SCOREBOARD_BOX");
  assert.equal(layoutError({ ...layout, teams: { home: "", away: "Away" } }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, firstPeriod: 7 }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, periods: "thirds" }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, templates: { home: [{ label: "x", aspect: 0.6, bitmap: [] }] } }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, templates: { home: new Array(401).fill(layout.templates.home[0]) } }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError("layout"), "ERROR_SCOREBOARD_LAYOUT");
});

test("arrays don't pass for objects, and a stored layout keeps only known fields", () => {
  assert.equal(layoutError({ ...layout, templates: [] }), "ERROR_SCOREBOARD_LAYOUT");
  assert.equal(layoutError({ ...layout, teams: ["Home", "Away"] }), "ERROR_SCOREBOARD_LAYOUT");
  const padded = {
    ...layout, extra: "x".repeat(1000),
    boxes: { ...layout.boxes, home: { ...layout.boxes.home, note: "x" } },
    templates: { home: [{ ...layout.templates.home[0], blob: "x" }] },
  };
  assert.equal(layoutError(padded), null);
  const clean = cleanLayout(padded as never);
  assert.deepEqual(Object.keys(clean).sort(), ["boxes", "firstPeriod", "periods", "teams", "templates", "version"]);
  assert.deepEqual(Object.keys(clean.boxes.home!), ["x", "y", "w", "h"]);
  assert.deepEqual(Object.keys(clean.templates.home![0]), ["label", "bitmap", "aspect"]);
});

test("boxesCentre is the middle of the drawn boxes, or of the frame", () => {
  assert.deepEqual(boxesCentre({}), { x: 0.5, y: 0.5 });
  const c = boxesCentre({ home: { x: 0.1, y: 0.8, w: 0.1, h: 0.1 }, away: { x: 0.3, y: 0.85, w: 0.1, h: 0.1 } });
  assert.ok(Math.abs(c.x - 0.25) < 1e-9 && Math.abs(c.y - 0.875) < 1e-9);
});
