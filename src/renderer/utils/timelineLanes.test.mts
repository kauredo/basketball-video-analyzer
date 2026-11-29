import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLanes } from "./timelineLanes.ts";
import type { CategoryNode } from "./clipFilters.ts";

const categories: CategoryNode[] = [
  {
    id: 1,
    name: "Offense",
    color: "#9947A0",
    children: [
      { id: 2, name: "Pick & Roll", color: "#DF5D9F" },
      { id: 3, name: "Isolation", color: "#B477AC" },
      { id: 4, name: "Fast Break", color: "#776CD0" },
      { id: 5, name: "Post Up", color: "#945665" },
    ],
  },
  { id: 6, name: "Transition", color: "#06954C" },
];
const family = new Map<number, Set<number>>([
  [1, new Set([1, 2, 3, 4, 5])],
  [2, new Set([2])],
  [3, new Set([3])],
  [4, new Set([4])],
  [5, new Set([5])],
  [6, new Set([6])],
]);

test("order is each parent then its children, empty lanes included", () => {
  const lanes = buildLanes(categories, [], family);
  assert.deepEqual(
    lanes.map((l) => [l.category.name, l.parentId]),
    [["Offense", null], ["Pick & Roll", 1], ["Isolation", 1], ["Fast Break", 1], ["Post Up", 1], ["Transition", null]],
  );
  assert.ok(lanes.every((l) => l.count === 0));
});

test("a parent rolls up one clip on each of three children", () => {
  const clips = [
    { id: 10, categoryIds: [2] },
    { id: 11, categoryIds: [3] },
    { id: 12, categoryIds: [5] },
  ];
  const lanes = buildLanes(categories, clips, family);
  const offense = lanes[0];
  assert.equal(offense.count, 3);
  assert.deepEqual(offense.ownClipIds, []);
  assert.deepEqual(offense.childClipIds, [10, 11, 12]);
  assert.equal(lanes.find((l) => l.category.name === "Fast Break")?.count, 0);
  assert.equal(lanes.find((l) => l.category.name === "Pick & Roll")?.count, 1);
});

test("a clip tagged with parent and child counts once and draws as the parent's own", () => {
  const lanes = buildLanes(categories, [{ id: 10, categoryIds: [1, 2] }], family);
  assert.equal(lanes[0].count, 1);
  assert.deepEqual(lanes[0].ownClipIds, [10]);
  assert.deepEqual(lanes[0].childClipIds, []);
  assert.deepEqual(lanes[1].ownClipIds, [10]);
});

test("children never carry child ticks and clips outside a family stay out", () => {
  const lanes = buildLanes(categories, [{ id: 10, categoryIds: [6] }], family);
  assert.equal(lanes[0].count, 0);
  assert.ok(lanes.filter((l) => l.parentId !== null).every((l) => l.childClipIds.length === 0));
  assert.equal(lanes[5].count, 1);
});
