import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import type { ScoreboardLayout } from "../shared/scoreboardLayout.ts";
import { migrateProjectVideos } from "./projectVideos.ts";
import {
  getScoreboardLayout, getScoreboardReadings, migrateScoreboard, saveScoreboardLayout, saveScoreboardReading,
} from "./scoreboardStore.ts";

const layout: ScoreboardLayout = {
  version: 1,
  boxes: { home: { x: 0.1, y: 0.9, w: 0.05, h: 0.05 }, away: { x: 0.3, y: 0.9, w: 0.05, h: 0.05 } },
  teams: { home: "Home", away: "Away" },
  periods: "quarters",
  firstPeriod: 1,
  templates: {},
};

const setup = () => {
  const db = new DatabaseSync(":memory:");
  // better-sqlite3 enforces foreign keys by default; say so here rather than rely on node:sqlite's default.
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(`
    CREATE TABLE projects (id INTEGER PRIMARY KEY, video_path TEXT, video_name TEXT);
    INSERT INTO projects VALUES (1, '/q1.mp4', 'q1'), (2, '/other.mp4', 'other');
  `);
  migrateProjectVideos(db);
  migrateScoreboard(db);
  migrateScoreboard(db);
  return db;
};

test("a layout and its readings belong to one project", () => {
  const db = setup();
  saveScoreboardLayout(db, 1, layout);
  saveScoreboardReading(db, 1, [[0, 0, 0, 600, 24], [0.5, 0, 0, 600, 24]]);
  saveScoreboardReading(db, 2, [[0, 1, 1, null, null]]);
  assert.deepEqual(getScoreboardLayout(db, 1), layout);
  assert.equal(getScoreboardLayout(db, 2), null);
  assert.deepEqual(Object.keys(getScoreboardReadings(db, 1)), ["1"]);
  assert.equal(getScoreboardReadings(db, 1)[1].length, 2);
});

test("new team names keep the readings; new boxes or digits drop them", () => {
  const db = setup();
  saveScoreboardLayout(db, 1, layout);
  saveScoreboardReading(db, 1, [[0, 0, 0, 600, 24]]);
  saveScoreboardLayout(db, 1, { ...layout, teams: { home: "CDC/AAUBI", away: "CN Natação" } });
  assert.equal(Object.keys(getScoreboardReadings(db, 1)).length, 1);
  saveScoreboardLayout(db, 1, { ...layout, boxes: { ...layout.boxes, shot: { x: 0.5, y: 0.9, w: 0.04, h: 0.05 } } });
  assert.equal(Object.keys(getScoreboardReadings(db, 1)).length, 0);
  assert.equal(getScoreboardLayout(db, 1)?.boxes.shot?.x, 0.5);
});

test("halves, a new first period or new digits drop the readings too, and only this project's", () => {
  const changes: Partial<ScoreboardLayout>[] = [
    { periods: "halves" },
    { firstPeriod: 3 },
    { templates: { home: [{ label: "1", aspect: 0.4, bitmap: new Array(216).fill(0) }] } },
  ];
  for (const change of changes) {
    const db = setup();
    saveScoreboardLayout(db, 1, layout);
    saveScoreboardLayout(db, 2, layout);
    saveScoreboardReading(db, 1, [[0, 0, 0, 600, 24]]);
    saveScoreboardReading(db, 2, [[0, 0, 0, 600, 24]]);
    saveScoreboardLayout(db, 1, { ...layout, ...change });
    assert.deepEqual(getScoreboardReadings(db, 1), {}, JSON.stringify(change));
    assert.equal(Object.keys(getScoreboardReadings(db, 2)).length, 1);
  }
});

test("reading a video again replaces its reading, and a damaged row reads as nothing", () => {
  const db = setup();
  saveScoreboardReading(db, 1, [[0, 0, 0, 600, 24]]);
  saveScoreboardReading(db, 1, [[0, 1, 0, 590, 14], [0.5, 1, 0, 590, 14]]);
  assert.equal(getScoreboardReadings(db, 1)[1].length, 2);
  db.exec("UPDATE scoreboard_readings SET samples = '[1,' WHERE project_video_id = 1");
  assert.deepEqual(getScoreboardReadings(db, 1), {});
});

test("deleting the project or the video deletes what was read", () => {
  const db = setup();
  saveScoreboardLayout(db, 1, layout);
  saveScoreboardReading(db, 1, [[0, 0, 0, 600, 24]]);
  db.exec("DELETE FROM project_videos WHERE id = 1");
  assert.deepEqual(getScoreboardReadings(db, 1), {});
  saveScoreboardReading(db, 2, [[0, 0, 0, 600, 24]]);
  db.exec("DELETE FROM projects WHERE id = 1");
  assert.equal(getScoreboardLayout(db, 1), null);
  assert.equal(Object.keys(getScoreboardReadings(db, 2)).length, 1);
});
