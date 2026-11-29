import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_ZOOM,
  followScroll,
  markingZoom,
  pxPerSecond,
  rulerTicks,
  scrollToTime,
  stepZoom,
  visibleRange,
  zoomTransition,
  type Phase,
} from "./timelineZoom.ts";

// The fixture recording with the Tag preset at 1440×900.
const g = { duration: 5139, viewportPx: 790, labelPx: 176 };

test("markingZoom gives a 15 s play at least 70 px", () => {
  const z = markingZoom(g, 1);
  assert.ok(Math.abs(z - 30.6) < 0.5, `got ${z}`);
  assert.ok(pxPerSecond(g, z) * 15 >= 70 - 1e-9);
});

test("markingZoom never zooms out", () => {
  assert.equal(markingZoom(g, 48), 48);
});

test("markingZoom stops at the ceiling for a 10-hour video", () => {
  assert.equal(markingZoom({ ...g, duration: 36000 }, 1), MAX_ZOOM);
});

test("markingZoom keeps the current zoom on geometry it cannot use", () => {
  assert.equal(markingZoom({ ...g, duration: 0 }, 2), 2);
  assert.equal(markingZoom({ ...g, duration: NaN }, 2), 2);
  assert.equal(markingZoom({ ...g, viewportPx: 176 }, 2), 2);
  assert.equal(markingZoom({ ...g, viewportPx: 100 }, 3), 3);
});

test("scrollToTime puts the time at 40% of the visible window", () => {
  const z = 30;
  const s = scrollToTime(g, z, 2162);
  const at = (2162 * pxPerSecond(g, z) - s) / (g.viewportPx - g.labelPx);
  assert.ok(Math.abs(at - 0.4) < 1e-9);
});

test("scrollToTime clamps at both ends", () => {
  assert.equal(scrollToTime(g, 30, 5), 0);
  assert.equal(scrollToTime(g, 30, 5139), 30 * 790 - 790);
  assert.equal(scrollToTime(g, 1, 2500), 0);
});

test("followScroll leaves the scroll alone inside the band", () => {
  const z = 30;
  const s = scrollToTime(g, z, 2162);
  assert.equal(followScroll(g, z, 2170, s), s);
});

test("followScroll re-centres once the playhead leaves the band", () => {
  const z = 30;
  const s = scrollToTime(g, z, 2162);
  const later = 2162 + 200;
  assert.equal(followScroll(g, z, later, s), scrollToTime(g, z, later));
  const earlier = 2162 - 60;
  assert.equal(followScroll(g, z, earlier, s), scrollToTime(g, z, earlier));
});

test("visibleRange covers the whole game at zoom 1", () => {
  const r = visibleRange(g, 1, 0);
  assert.equal(r.start, 0);
  assert.ok(Math.abs(r.end - 5139) < 1e-9);
});

test("visibleRange narrows when zoomed and scrolled", () => {
  const z = 30;
  const s = scrollToTime(g, z, 2162);
  const r = visibleRange(g, z, s);
  assert.ok(r.start < 2162 && r.end > 2162);
  assert.ok(Math.abs((r.end - r.start) * pxPerSecond(g, z) - (790 - 176)) < 1e-6);
});

test("zoomTransition for every pair of phases", () => {
  const expected: Record<string, "enter" | "exit" | null> = {
    "idle>idle": null,
    "idle>marking": "enter",
    "idle>marked": null,
    "marking>idle": "exit",
    "marking>marking": null,
    "marking>marked": "exit",
    "marked>idle": null,
    "marked>marking": "enter",
    "marked>marked": null,
  };
  const phases: Phase[] = ["idle", "marking", "marked"];
  for (const a of phases)
    for (const b of phases) assert.equal(zoomTransition(a, b), expected[`${a}>${b}`], `${a}>${b}`);
});

test("stepZoom walks the steps from any value", () => {
  assert.equal(stepZoom(1, -1), 1);
  assert.equal(stepZoom(1, 1), 1.5);
  assert.equal(stepZoom(30.6, 1), 32);
  assert.equal(stepZoom(30.6, -1), 24);
  assert.equal(stepZoom(120, 1), 120);
  assert.equal(stepZoom(3, 1), 4);
  assert.equal(stepZoom(3, -1), 2);
});

test("rulerTicks picks a nice interval at least 100 px apart", () => {
  assert.equal(rulerTicks(g, 1).interval, 900);
  assert.equal(rulerTicks(g, 30.6).interval, 30);
  const { times } = rulerTicks(g, 1);
  assert.deepEqual(times, [0, 900, 1800, 2700, 3600, 4500]);
});

test("rulerTicks draws nothing without a duration", () => {
  assert.deepEqual(rulerTicks({ ...g, duration: 0 }, 1).times, []);
});
