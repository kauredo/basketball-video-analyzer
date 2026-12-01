import assert from "node:assert/strict";
import { test } from "node:test";
import { RawFrames, cropFilter, cropTimes, cropsPerVideo, sampleFilter } from "./scoreboardFrames.ts";

test("the filter crops the region at 2 fps in gray", () => {
  assert.equal(sampleFilter({ x: 550, y: 970, w: 820, h: 110 }), "fps=2,crop=820:110:550:970,format=gray");
  assert.equal(cropFilter({ x: 550, y: 970, w: 820, h: 110 }), "crop=820:110:550:970,format=gray");
});

test("chunks of any size become whole frames, in order", () => {
  const frames = new RawFrames(4);
  const out = [
    ...frames.push(Buffer.from([1, 2, 3])),
    ...frames.push(Buffer.from([4, 5, 6, 7, 8, 9, 10, 11, 12, 13])),
    ...frames.push(Buffer.from([14, 15, 16])),
  ];
  assert.deepEqual(out.map(f => [...f]), [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]);
});

test("a frame keeps its bytes after later chunks arrive", () => {
  const frames = new RawFrames(2);
  const chunk = Buffer.from([1, 2, 3]);
  const [first] = frames.push(chunk);
  chunk.fill(0); // Node reuses stdout's buffers
  frames.push(Buffer.from([9, 9, 9]));
  assert.deepEqual([...first], [1, 2]);
});

test("crops spread over each video, inside its middle 90%", () => {
  assert.deepEqual(cropTimes(100, 2), [27.5, 72.5]);
  for (const t of cropTimes(1500, 8)) assert.ok(t >= 75 && t <= 1425);
  assert.equal(cropsPerVideo(40, 5), 8);
  assert.equal(cropsPerVideo(40, 60), 1);
  assert.equal(cropsPerVideo(40, 0), 0);
});
