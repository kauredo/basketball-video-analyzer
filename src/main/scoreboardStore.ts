import type { ScoreboardLayout, StoredSample } from "../shared/scoreboardLayout.ts";

interface ScoreboardDb {
  exec(sql: string): unknown;
  prepare(sql: string): {
    run(...params: (number | string)[]): unknown;
    all(...params: (number | string)[]): unknown[];
  };
}

// A damaged row reads as nothing, so the coach can read the video again.
const parseStored = <T>(text: string): T | null => {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
};

export const migrateScoreboard = (db: ScoreboardDb): void => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS scoreboard_layouts (
      project_id INTEGER PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
      layout TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS scoreboard_readings (
      project_video_id INTEGER PRIMARY KEY REFERENCES project_videos(id) ON DELETE CASCADE,
      samples TEXT NOT NULL,
      read_at TEXT NOT NULL
    );
  `);
};

export const getScoreboardLayout = (db: ScoreboardDb, projectId: number): ScoreboardLayout | null => {
  const row = db.prepare("SELECT layout FROM scoreboard_layouts WHERE project_id = ?").all(projectId)[0] as
    { layout: string } | undefined;
  return row ? parseStored<ScoreboardLayout>(row.layout) : null;
};

// What changes the readings: team names alone don't.
const readingKey = (layout: ScoreboardLayout) =>
  JSON.stringify([layout.boxes, layout.periods, layout.firstPeriod, layout.templates]);

/** Saves the layout. Readings made with different boxes, periods or digits are deleted. */
export const saveScoreboardLayout = (db: ScoreboardDb, projectId: number, layout: ScoreboardLayout): void => {
  const before = getScoreboardLayout(db, projectId);
  if (before && readingKey(before) !== readingKey(layout)) {
    db.prepare(`DELETE FROM scoreboard_readings WHERE project_video_id IN
      (SELECT id FROM project_videos WHERE project_id = ?)`).run(projectId);
  }
  db.prepare(`INSERT INTO scoreboard_layouts (project_id, layout) VALUES (?, ?)
    ON CONFLICT(project_id) DO UPDATE SET layout = excluded.layout`).run(projectId, JSON.stringify(layout));
};

/** Readings of the project's videos, by project video id. */
export const getScoreboardReadings = (db: ScoreboardDb, projectId: number): Record<number, StoredSample[]> => {
  const rows = db.prepare(`SELECT r.project_video_id AS id, r.samples FROM scoreboard_readings r
    JOIN project_videos v ON v.id = r.project_video_id WHERE v.project_id = ?`).all(projectId) as
    { id: number; samples: string }[];
  return Object.fromEntries(rows.flatMap(row => {
    const samples = parseStored<StoredSample[]>(row.samples);
    return samples ? [[row.id, samples]] : [];
  }));
};

export const saveScoreboardReading = (db: ScoreboardDb, projectVideoId: number, samples: StoredSample[]): void => {
  db.prepare(`INSERT INTO scoreboard_readings (project_video_id, samples, read_at) VALUES (?, ?, ?)
    ON CONFLICT(project_video_id) DO UPDATE SET samples = excluded.samples, read_at = excluded.read_at`)
    .run(projectVideoId, JSON.stringify(samples), new Date().toISOString());
};
