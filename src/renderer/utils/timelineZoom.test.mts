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
  TICK_MIN_PX,
  markZoomAction,
} from "./timelineZoom.ts";
import { markPhase, type MarkPhase } from "./marking.ts";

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
  const phases: MarkPhase[] = ["idle", "marking", "marked"];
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

test("followScroll keeps the scroll with the playhead exactly at 10% and at 85%", () => {
  // Zoom 2 on 1000 s over a 1000 px track: 2 px a second, so the band edges are exact.
  const even = { duration: 1000, viewportPx: 1000, labelPx: 0 };
  const s = 500;
  assert.equal(followScroll(even, 2, 300, s), s);
  assert.equal(followScroll(even, 2, 675, s), s);
  assert.equal(followScroll(even, 2, 290, s), scrollToTime(even, 2, 290));
  assert.equal(followScroll(even, 2, 680, s), scrollToTime(even, 2, 680));
  assert.notEqual(scrollToTime(even, 2, 290), s);
});

test("markingZoom keeps the current zoom when the label column is as wide as the viewport", () => {
  assert.equal(markingZoom({ ...g, labelPx: g.viewportPx }, 2), 2);
  assert.equal(markingZoom({ ...g, labelPx: g.viewportPx + 1 }, 2), 2);
});

test("rulerTicks takes an interval exactly TICK_MIN_PX wide and skips one just under it", () => {
  // 100 s across 10000 px of track: 1 s is exactly 100 px.
  const exact = { duration: 100, viewportPx: 100 * TICK_MIN_PX + 100, labelPx: 100 };
  assert.equal(rulerTicks(exact, 1).interval, 1);
  assert.equal(rulerTicks({ ...exact, viewportPx: exact.viewportPx - 1 }, 1).interval, 2);
});

test("markPhase feeds zoomTransition: Mark In zooms, Mark Out and clearing restore", () => {
  assert.equal(zoomTransition(markPhase(null, null), markPhase(10, null)), "enter");
  assert.equal(zoomTransition(markPhase(10, null), markPhase(10, 20)), "exit");
  assert.equal(zoomTransition(markPhase(10, null), markPhase(null, null)), "exit");
  assert.equal(zoomTransition(markPhase(10, 20), markPhase(null, null)), null);
});

test("markZoomAction enters, exits, re-centres on a moved Mark In, and otherwise does nothing", () => {
  assert.equal(markZoomAction("idle", "marking", null, 10), "enter");
  assert.equal(markZoomAction("marked", "marking", 10, 30), "enter");
  assert.equal(markZoomAction("marking", "marked", 10, 10), "exit");
  assert.equal(markZoomAction("marking", "idle", 10, null), "exit");
  assert.equal(markZoomAction("marking", "marking", 10, 12), "recentre");
  assert.equal(markZoomAction("marking", "marking", 10, 10), null);
  assert.equal(markZoomAction("marked", "marked", 10, 10), null);
  assert.equal(markZoomAction("idle", "idle", null, null), null);
});
