import type { ReceivedInPlace } from "./bundleFiles";
import {
  findReceivedInPlace, insertProjectVideo, listProjectVideos, markReceivedInPlace, migrateProjectVideos,
} from "./projectVideos";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { app } from "electron";
import log from "electron-log";
import { dropProjectsVideoPathUnique } from "./projectsMigration";
import { relinkVideoRows } from "./relink";
import { categoryUpdateFields } from "./categoryColumns";
import { DEFAULT_BASKETBALL_PRESET, repaletteRows } from "../shared/categoryPalette";
import { addPermanentIds, UID_TABLES, UidTable } from "./permanentIds";
import { randomUUID } from "crypto";
import {
  NewShareSnapshot, createShareSnapshotsTable, getShareSnapshot, insertShareSnapshot, latestReceivedSnapshot,
  saveShareSnapshot as saveShareSnapshotRow,
} from "./shareSnapshots";
import { MergeFiles, applyMerge } from "./shareApply";
import { MergePlan } from "./shareMerge";
import { readSessionSource } from "./sessionSource";
import {
  getScoreboardLayout, getScoreboardReadings, migrateScoreboard, saveScoreboardLayout, saveScoreboardReading,
} from "./scoreboardStore";
import type { ScoreboardLayout, StoredSample } from "../shared/scoreboardLayout";

let db: Database.Database;

// Captures a fatal database-init failure so the renderer can surface it
// instead of silently treating a broken DB as "zero projects" (which used to
// leave the window blank with no Select Project panel and no error).
let dbInitError: string | null = null;
let dbPathUsed = "";

export const getDbStatus = (): {
  ok: boolean;
  error: string | null;
  dbPath: string;
  logPath: string;
} => ({
  ok: dbInitError === null,
  error: dbInitError,
  dbPath: dbPathUsed,
  logPath: path.join(app.getPath("logs"), "main.log"),
});

export interface Category {
  id?: number;
  name: string;
  color: string;
  description?: string;
  parent_id?: number | null; // For subcategories
  project_id: number; // Required for project-specific categories
  uid?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryPreset {
  id?: number;
  preset_name: string;
  category_name: string;
  color: string;
  description?: string;
  parent_name?: string | null; // For subcategories within preset
  sort_order?: number;
  created_at?: string;
}

export interface Project {
  id?: number;
  name: string;
  video_path: string;
  video_name: string;
  description?: string;
  uid?: string;
  created_at?: string;
  last_opened?: string;
}

export interface Player {
  id?: number;
  name: string;
  number?: string | null; // Jersey number, optional
  project_id: number;
  uid?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Annotation {
  id?: number;
  project_id: number;
  video_path: string;
  timestamp: number; // video seconds
  data: string; // JSON-encoded shape list
  display_seconds?: number | null; // null = use the global replay setting
  pause_playback?: boolean; // stored as 0/1
  uid?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Clip {
  id?: number;
  project_id: number;
  video_path: string;
  output_path: string;
  thumbnail_path?: string;
  start_time: number;
  end_time: number;
  duration: number;
  title: string;
  categories: string; // JSON array of category IDs
  players?: string; // JSON array of player IDs
  quarter?: string | null;
  court_x?: number | null; // normalized 0-1, baseline at top; null = no location
  court_y?: number | null;
  notes?: string;
  /** Review state a coach sets after watching the cut. null = unset.
      The union is repeated rather than imported from types/global: pulling
      that file in as a module here breaks the ambient Window augmentation the
      renderer relies on. */
  status?: "keep" | "cut" | "review" | null;
  /** Which saved drawings the file was cut with. null = cut before this was
      tracked; the sync compares it as "" (none), so an old clip is re-cut
      only if a saved drawing overlaps it. */
  drawings_key?: string | null;
  /** The live drawing burned into the whole clip at creation, kept so a
      re-cut can burn it again. */
  overlay_path?: string | null;
  uid?: string;
  created_at?: string;
  updated_at?: string;
}

export interface KeyBindings {
  markInKey: string;
  markOutKey: string;
}

export const setupDatabase = () => {
  try {
    const dbPath = path.join(app.getPath("userData"), "clip-cutter.db");
    dbPathUsed = dbPath;
    console.log("Database path:", dbPath);

    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");

    migrateDatabase();
    createTables();
    if (dropProjectsVideoPathUnique(db)) {
      console.log("Dropped UNIQUE on projects.video_path");
    }
    migrateProjectVideos(db);
    migrateScoreboard(db);
    migrateClipColumns();
    migrateAnnotationColumns();
    const backfilled = addPermanentIds(db);
    if (backfilled > 0) console.log(`Gave ${backfilled} rows a permanent uid`);
    insertDefaultCategories();
    migrateClipPaths();
    dbInitError = null;
    console.log("Database setup complete");
  } catch (error) {
    dbInitError =
      error instanceof Error ? error.message : String(error);
    // Persist to the log file (console output is invisible in a packaged app),
    // so a user hitting this can send us the full error/stack.
    log.error("Error setting up database:", error);
    console.error("Error setting up database:", error);
  }
};

// Recovers clip files left behind by historical clips-dir migrations.
// Old releases stored clips at:
//   ~/Documents/Basketball Clip Cutter/clips/   (earliest)
//   ~/Documents/Basketball Video Analyzer/clips/ (intermediate)
// Current releases use userData/clips/. If a clip's stored path no longer
// resolves, search those known locations by basename and update the row.
// Pure pointer update — files are never moved.
const migrateClipPaths = () => {
  try {
    const clips = db
      .prepare("SELECT id, output_path, thumbnail_path, overlay_path FROM clips")
      .all() as Array<{
      id: number;
      output_path: string;
      thumbnail_path: string | null;
      overlay_path: string | null;
    }>;

    if (clips.length === 0) return;

    const documentsDir = app.getPath("documents");
    const userDataDir = app.getPath("userData");
    const currentClipsDir = path.join(userDataDir, "clips");
    const currentPrefix = currentClipsDir.endsWith(path.sep)
      ? currentClipsDir
      : currentClipsDir + path.sep;
    const legacyRoots = [
      path.join(documentsDir, "Basketball Video Analyzer", "clips"),
      path.join(documentsDir, "Basketball Clip Cutter", "clips"),
    ].filter((root) => fs.existsSync(root));
    const searchRoots = [currentClipsDir, ...legacyRoots].filter((root) =>
      fs.existsSync(root),
    );
    if (searchRoots.length === 0) return;

    // Fast path: when no legacy clip directories exist on disk, any path already
    // pointing into userData/clips cannot be recovered from anywhere else, so
    // skip per-file stat syscalls on startup.
    const hasLegacyRoots = legacyRoots.length > 0;
    const isCurrentPath = (p: string | null | undefined) =>
      !p || p.startsWith(currentPrefix);
    const candidates = hasLegacyRoots
      ? clips
      : clips.filter(
          (c) =>
            !isCurrentPath(c.output_path) ||
            !isCurrentPath(c.thumbnail_path) ||
            !isCurrentPath(c.overlay_path),
        );
    if (candidates.length === 0) return;

    // Index each existing directory once instead of issuing O(N) stat calls per root.
    let rootFiles: Array<{ root: string; names: Set<string> }> | null = null;
    const getRootFiles = () => {
      if (!rootFiles) {
        rootFiles = searchRoots.map((root) => {
          try {
            return { root, names: new Set(fs.readdirSync(root)) };
          } catch {
            return { root, names: new Set<string>() };
          }
        });
      }
      return rootFiles;
    };

    const resolve = (storedPath: string | null | undefined): string | null => {
      if (!storedPath) return null;
      if (!hasLegacyRoots && storedPath.startsWith(currentPrefix)) return storedPath;
      if (fs.existsSync(storedPath)) return storedPath;
      const basename = path.basename(storedPath);
      for (const { root, names } of getRootFiles()) {
        if (names.has(basename)) return path.join(root, basename);
      }
      return null;
    };

    const updateStmt = db.prepare(
      "UPDATE clips SET output_path = ?, thumbnail_path = ?, overlay_path = ? WHERE id = ?",
    );

    let recovered = 0;
    const txn = db.transaction((rows: typeof candidates) => {
      for (const clip of rows) {
        const newOutput = resolve(clip.output_path);
        const newThumbnail = resolve(clip.thumbnail_path);
        const newOverlay = resolve(clip.overlay_path);

        const outputChanged = newOutput && newOutput !== clip.output_path;
        const thumbnailChanged =
          newThumbnail && newThumbnail !== clip.thumbnail_path;
        const overlayChanged = newOverlay && newOverlay !== clip.overlay_path;

        if (outputChanged || thumbnailChanged || overlayChanged) {
          updateStmt.run(
            newOutput ?? clip.output_path,
            newThumbnail ?? clip.thumbnail_path,
            newOverlay ?? clip.overlay_path,
            clip.id,
          );
          recovered++;
        }
      }
    });
    txn(candidates);

    if (recovered > 0) {
      console.log(
        `Recovered ${recovered} clip path(s) from older app versions`,
      );
    }
  } catch (error) {
    console.error("Error migrating clip paths:", error);
  }
};

const migrateDatabase = () => {
  try {
    // Check if clips table exists first
    const clipsTableExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='clips'")
      .get();

    if (!clipsTableExists) {
      console.log("Clips table doesn't exist yet - skipping clips migration");
      return;
    }

    // Check if we need to migrate existing clips table
    const tableInfo = db.prepare("PRAGMA table_info(clips)").all() as Array<{
      name: string;
    }>;
    const hasProjectId = tableInfo.some((col) => col.name === "project_id");

    if (!hasProjectId) {
      console.log("Migrating database schema...");

      // First, create the projects table
      db.exec(`
        CREATE TABLE IF NOT EXISTS projects (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          video_path TEXT NOT NULL,
          video_name TEXT NOT NULL,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_opened DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create a temporary clips table with the new schema
      db.exec(`
        CREATE TABLE clips_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          video_path TEXT NOT NULL,
          output_path TEXT NOT NULL,
          thumbnail_path TEXT,
          start_time REAL NOT NULL,
          end_time REAL NOT NULL,
          duration REAL NOT NULL,
          title TEXT NOT NULL,
          categories TEXT NOT NULL,
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
        )
      `);

      // Get existing clips
      const existingClips = db.prepare("SELECT * FROM clips").all() as Array<{
        id: number;
        video_path: string;
        output_path: string;
        thumbnail_path?: string;
        start_time: number;
        end_time: number;
        duration: number;
        title: string;
        categories: string;
        notes?: string;
        created_at: string;
      }>;

      if (existingClips.length > 0) {
        console.log(`Migrating ${existingClips.length} existing clips...`);

        // Create projects for unique video paths and migrate clips
        const videoPathToProjectId = new Map<string, number>();

        for (const clip of existingClips) {
          let projectId = videoPathToProjectId.get(clip.video_path);

          if (!projectId) {
            // Create a new project for this video
            const videoName =
              clip.video_path.split(/[/\\]/).pop() || "Untitled Video";
            const projectName = videoName.replace(/\.[^/.]+$/, ""); // Remove extension

            const stmt = db.prepare(`
              INSERT INTO projects (name, video_path, video_name, description)
              VALUES (?, ?, ?, ?)
            `);

            const result = stmt.run(
              projectName,
              clip.video_path,
              videoName,
              `Migrated project for ${videoName}`,
            );

            projectId = result.lastInsertRowid as number;
            videoPathToProjectId.set(clip.video_path, projectId);
          }

          // Insert clip with project_id
          const insertStmt = db.prepare(`
            INSERT INTO clips_new (project_id, video_path, output_path, thumbnail_path, start_time, end_time, duration, title, categories, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);

          insertStmt.run(
            projectId,
            clip.video_path,
            clip.output_path,
            clip.thumbnail_path,
            clip.start_time,
            clip.end_time,
            clip.duration,
            clip.title,
            clip.categories,
            clip.notes,
            clip.created_at,
          );
        }
      }

      // Drop old table and rename new one
      db.exec("DROP TABLE clips");
      db.exec("ALTER TABLE clips_new RENAME TO clips");

      console.log("Database migration completed successfully");
    }

    // Check if categories table exists first
    const categoriesTableExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='categories'")
      .get();

    if (!categoriesTableExists) {
      console.log("Categories table doesn't exist yet - skipping categories migration");
      // Don't return - continue to check other migrations
    } else {
      // Check if we need to add parent_id to categories table for subcategories
    const categoriesTableInfo = db
      .prepare("PRAGMA table_info(categories)")
      .all() as Array<{
      name: string;
    }>;
    const hasParentId = categoriesTableInfo.some(
      (col) => col.name === "parent_id",
    );
    const hasProjectIdInCategories = categoriesTableInfo.some(
      (col) => col.name === "project_id",
    );

    if (!hasParentId) {
      console.log("Adding subcategories support...");

      // Add parent_id column to categories table
      db.exec(`
        ALTER TABLE categories 
        ADD COLUMN parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE
      `);

      console.log("Subcategories support added successfully");
    }

    if (!hasProjectIdInCategories) {
      console.log("Adding project-specific categories support...");

      // Add project_id column to categories table
      db.exec(`
        ALTER TABLE categories 
        ADD COLUMN project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE
      `);

      console.log("Project-specific categories support added successfully");
    }

    // Always check and fix categories table constraints if needed
    // Get the current table schema
    const constraintCheckResult = db
      .prepare(
        `
      SELECT sql FROM sqlite_master WHERE type='table' AND name='categories'
    `,
      )
      .get() as { sql: string } | undefined;

    console.log("Current categories table schema:", constraintCheckResult?.sql);

    // If the table exists but doesn't have the correct composite constraint, fix it
    if (
      constraintCheckResult &&
      constraintCheckResult.sql &&
      !constraintCheckResult.sql.includes("UNIQUE(name, parent_id, project_id)")
    ) {
      console.log("Categories table has incorrect constraints. Fixing...");

      // Backup existing categories
      const existingCategories = db
        .prepare("SELECT * FROM categories")
        .all() as Category[];
      console.log(
        `Backing up ${existingCategories.length} existing categories`,
      );

      // Drop and recreate the table with proper constraints
      db.exec("DROP TABLE IF EXISTS categories");
      db.exec(`
        CREATE TABLE categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          color TEXT NOT NULL,
          description TEXT,
          parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
          project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(name, parent_id, project_id)
        )
      `);

      // Restore data with default project_id if missing
      if (existingCategories.length > 0) {
        const insertStmt = db.prepare(`
          INSERT INTO categories (name, color, description, parent_id, project_id, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `);

        let restoredCount = 0;
        for (const category of existingCategories) {
          try {
            insertStmt.run(
              category.name,
              category.color,
              category.description,
              category.parent_id,
              category.project_id || 1, // Default to project 1 if no project_id
              category.created_at || new Date().toISOString(),
            );
            restoredCount++;
          } catch (error) {
            console.log(
              `Skipping duplicate category: ${category.name} - ${error}`,
            );
          }
        }
        console.log(`Restored ${restoredCount} categories`);
      }

      console.log("Categories table constraints fixed successfully");
    } else {
      console.log("Categories table constraints are correct");
    }

    // Check if we need to create or migrate the category_presets table
    const tablesResult = db
      .prepare(
        `
      SELECT name FROM sqlite_master WHERE type='table' AND name='category_presets'
    `,
      )
      .all();

    if (tablesResult.length === 0) {
      console.log("Creating category presets table...");

      // Create the new category_presets table
      db.exec(`
        CREATE TABLE category_presets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          preset_name TEXT NOT NULL,
          category_name TEXT NOT NULL,
          color TEXT NOT NULL,
          description TEXT,
          parent_name TEXT,
          sort_order INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(preset_name, category_name, parent_name)
        )
      `);

      console.log("Category presets table created successfully");
    } else {
      // Check if the existing table has the old structure
      const presetTableInfo = db
        .prepare("PRAGMA table_info(category_presets)")
        .all() as Array<{
        name: string;
      }>;

      const hasOldStructure =
        presetTableInfo.some((col) => col.name === "name") &&
        presetTableInfo.some((col) => col.name === "categories") &&
        !presetTableInfo.some((col) => col.name === "preset_name");

      if (hasOldStructure) {
        console.log("Migrating old preset table structure...");

        // Get existing presets from old structure
        const oldPresets = db
          .prepare("SELECT * FROM category_presets")
          .all() as Array<{
          name: string;
          categories: string;
        }>;

        // Rename old table
        db.exec("ALTER TABLE category_presets RENAME TO category_presets_old");

        // Create new table
        db.exec(`
          CREATE TABLE category_presets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            preset_name TEXT NOT NULL,
            category_name TEXT NOT NULL,
            color TEXT NOT NULL,
            description TEXT,
            parent_name TEXT,
            sort_order INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(preset_name, category_name, parent_name)
          )
        `);

        // Migrate old presets to new structure
        for (const oldPreset of oldPresets) {
          try {
            const categories = JSON.parse(oldPreset.categories) as Category[];
            for (let i = 0; i < categories.length; i++) {
              const category = categories[i];
              let parentName = null;

              // Try to find parent by parent_id
              if (category.parent_id) {
                const parent = categories.find(
                  (c) => c.id === category.parent_id,
                );
                parentName = parent?.name || null;
              }

              db.prepare(
                `
                INSERT INTO category_presets (preset_name, category_name, color, description, parent_name, sort_order)
                VALUES (?, ?, ?, ?, ?, ?)
              `,
              ).run(
                oldPreset.name,
                category.name,
                category.color,
                category.description || null,
                parentName,
                i,
              );
            }
          } catch (error) {
            console.log(`Error migrating preset ${oldPreset.name}:`, error);
          }
        }

        // Drop old table
        db.exec("DROP TABLE category_presets_old");

        console.log("Old preset table structure migrated successfully");
      }
    }

    // Migrate any existing global categories (project_id = NULL) to presets
    const globalCategories = db
      .prepare(
        `
      SELECT * FROM categories WHERE project_id IS NULL
    `,
      )
      .all() as Category[];

    if (globalCategories.length > 0) {
      console.log(
        `Migrating ${globalCategories.length} global categories to presets...`,
      );

      // Create a "Default" preset from existing global categories
      for (const category of globalCategories) {
        try {
          db.prepare(
            `
            INSERT INTO category_presets (preset_name, category_name, color, description, sort_order)
            VALUES (?, ?, ?, ?, ?)
          `,
          ).run(
            "Default",
            category.name,
            category.color,
            category.description || null,
            0,
          );
        } catch (error) {
          console.log(`Skipping duplicate category: ${category.name}`);
        }
      }

      // Remove global categories from categories table
      db.exec("DELETE FROM categories WHERE project_id IS NULL");

      console.log("Global categories migrated to presets successfully");
    }
    } // Close the else block for categoriesTableExists check
  } catch (error) {
    console.error("Error during database migration:", error);
    // Don't throw - allow database setup to continue
    console.log("Continuing with database setup despite migration errors...");
  }
};

const setupKeyBindingsTable = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS key_bindings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    INSERT OR IGNORE INTO key_bindings (key, value) VALUES
      ('markInKey', 'z'),
      ('markOutKey', 'm');
  `);
};

const createTables = () => {
  // Projects table
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      video_path TEXT NOT NULL,
      video_name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_opened DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Categories table - for project-specific categories
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      description TEXT,
      parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(name, parent_id, project_id)
    )
  `);

  // Category presets table - for global preset templates
  db.exec(`
    CREATE TABLE IF NOT EXISTS category_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      preset_name TEXT NOT NULL,
      category_name TEXT NOT NULL,
      color TEXT NOT NULL,
      description TEXT,
      parent_name TEXT, -- Reference to parent by name within same preset
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(preset_name, category_name, parent_name)
    )
  `);

  // Players table - for project-specific players
  db.exec(`
    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      number TEXT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(name, project_id)
    )
  `);

  // Clips table
  db.exec(`
    CREATE TABLE IF NOT EXISTS clips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      video_path TEXT NOT NULL,
      output_path TEXT NOT NULL,
      thumbnail_path TEXT,
      start_time REAL NOT NULL,
      end_time REAL NOT NULL,
      duration REAL NOT NULL,
      title TEXT NOT NULL,
      categories TEXT NOT NULL,
      players TEXT DEFAULT '[]',
      quarter TEXT,
      court_x REAL,
      court_y REAL,
      notes TEXT,
      status TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
    )
  `);

  // Annotations table - saved telestration drawings tied to a moment in a
  // source video. `data` is the JSON shape list; `timestamp` is video seconds.
  db.exec(`
    CREATE TABLE IF NOT EXISTS annotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      video_path TEXT NOT NULL,
      timestamp REAL NOT NULL,
      data TEXT NOT NULL,
      display_seconds REAL,
      pause_playback INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
    )
  `);

  // The session JSON of each share sent or received, so a copy that comes
  // back can be compared against what was sent.
  createShareSnapshotsTable(db);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_projects_video_path ON projects(video_path);
    CREATE INDEX IF NOT EXISTS idx_clips_project_id ON clips(project_id);
    CREATE INDEX IF NOT EXISTS idx_clips_project_created ON clips(project_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_clips_video_path ON clips(video_path);
    CREATE INDEX IF NOT EXISTS idx_clips_categories ON clips(categories);
    CREATE INDEX IF NOT EXISTS idx_categories_project_id ON categories(project_id);
    CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);
    CREATE INDEX IF NOT EXISTS idx_players_project_id ON players(project_id);
    CREATE INDEX IF NOT EXISTS idx_annotations_project_id ON annotations(project_id);
    CREATE INDEX IF NOT EXISTS idx_annotations_project_video ON annotations(project_id, video_path);
  `);

  setupKeyBindingsTable();
};

// Idempotent migration: add players/quarter columns to pre-existing clips tables.
// SQLite backfills existing rows with the column default ('[]' / NULL).
const migrateClipColumns = () => {
  try {
    const columns = db.prepare("PRAGMA table_info(clips)").all() as Array<{
      name: string;
    }>;
    const has = (name: string) => columns.some((col) => col.name === name);

    if (!has("players")) {
      db.exec("ALTER TABLE clips ADD COLUMN players TEXT DEFAULT '[]'");
      console.log("Added players column to clips");
    }
    if (!has("quarter")) {
      db.exec("ALTER TABLE clips ADD COLUMN quarter TEXT");
      console.log("Added quarter column to clips");
    }
    if (!has("court_x")) {
      db.exec("ALTER TABLE clips ADD COLUMN court_x REAL");
      console.log("Added court_x column to clips");
    }
    if (!has("court_y")) {
      db.exec("ALTER TABLE clips ADD COLUMN court_y REAL");
      console.log("Added court_y column to clips");
    }
    if (!has("status")) {
      db.exec("ALTER TABLE clips ADD COLUMN status TEXT");
      console.log("Added status column to clips");
    }
    if (!has("drawings_key")) {
      db.exec("ALTER TABLE clips ADD COLUMN drawings_key TEXT");
      console.log("Added drawings_key column to clips");
    }
    if (!has("overlay_path")) {
      db.exec("ALTER TABLE clips ADD COLUMN overlay_path TEXT");
      console.log("Added overlay_path column to clips");
    }
  } catch (error) {
    console.error("Error migrating clip columns:", error);
  }
};

const insertDefaultCategories = () => {
  try {
    // The preset rows are seeded with INSERT OR IGNORE, so an install that
    // already has them would never see a palette change. Re-colour only the
    // rows still holding the old default: a preset the user has recoloured
    // keeps their choice, and nobody's existing projects are touched, because
    // those carry their own colours in the categories table.
    const repaletteStmt = db.prepare(`
      UPDATE category_presets SET color = ?
      WHERE preset_name = 'Basketball' AND category_name = ? AND upper(color) = ?
    `);
    const recoloured = repaletteRows(
      (newColor, name, oldColor) => repaletteStmt.run(newColor, name, oldColor).changes,
    );
    if (recoloured > 0) {
      console.log(`Re-coloured ${recoloured} default category presets`);
    }

    // Check if we already have presets
    const existingPresets = db
      .prepare("SELECT COUNT(*) as count FROM category_presets")
      .get() as { count: number };

    if (existingPresets.count > 0) {
      console.log("Presets already exist, skipping default preset insertion");
      return;
    }

    console.log("Creating default Basketball preset...");

    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO category_presets (preset_name, category_name, color, description, parent_name, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    let insertedCount = 0;
    for (const category of DEFAULT_BASKETBALL_PRESET) {
      const result = insertStmt.run(
        "Basketball",
        category.name,
        category.color,
        category.description,
        category.parent,
        category.order
      );
      if (result.changes > 0) insertedCount++;
    }

    console.log(`Created default Basketball preset with ${insertedCount} categories`);
  } catch (error) {
    console.error("Error inserting default categories:", error);
  }
};

// Project operations
export const createProject = (
  project: Omit<Project, "id" | "uid" | "created_at" | "last_opened">,
  { uid = randomUUID(), recordingUid = randomUUID() }: { uid?: string; recordingUid?: string } = {},
): Project => {
  try {
    const stmt = db.prepare(`
      INSERT INTO projects (name, video_path, video_name, description, uid, last_opened)
      VALUES (?, ?, ?, ?, ?, STRFTIME('%Y-%m-%d %H:%M:%f', 'now'))
    `);

    const result = db.transaction(() => {
      const created = stmt.run(project.name, project.video_path, project.video_name, project.description || null, uid);
      insertProjectVideo(db, Number(created.lastInsertRowid), project.video_path, project.video_name, recordingUid);
      return created;
    })();

    return {
      id: result.lastInsertRowid as number,
      ...project,
      uid,
      created_at: new Date().toISOString(),
      last_opened: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Error creating project:", error);
    throw error;
  }
};

export const inProjectTransaction = <T>(operation: () => T): T => db.transaction(operation)();

export const getProjectVideos = (projectId: number) => listProjectVideos(db, projectId);

export const getProjectScoreboard = (projectId: number) => ({
  layout: getScoreboardLayout(db, projectId),
  readings: getScoreboardReadings(db, projectId),
});

export const saveProjectScoreboardLayout = (projectId: number, layout: ScoreboardLayout) =>
  saveScoreboardLayout(db, projectId, layout);

export const saveProjectScoreboardReading = (projectVideoId: number, samples: StoredSample[]) =>
  saveScoreboardReading(db, projectVideoId, samples);

export const addProjectVideo = (projectId: number, videoPath: string, videoName: string, uid?: string) =>
  insertProjectVideo(db, projectId, videoPath, videoName, uid);

export const setReceivedInPlace = (projectId: number, videoPath: string, file: ReceivedInPlace) =>
  markReceivedInPlace(db, projectId, videoPath, file);

export const getReceivedInPlace = (videoPath: string) => findReceivedInPlace(db, videoPath);

export const getProjectVideoPaths = (): string[] =>
  (db.prepare("SELECT DISTINCT video_path FROM project_videos").all() as { video_path: string }[])
    .map(row => row.video_path);

export const getProjectsByVideoPath = (videoPath: string): Project[] => {
  try {
    const stmt = db.prepare(
      `SELECT projects.* FROM projects JOIN project_videos ON projects.id = project_videos.project_id
        WHERE project_videos.video_path = ? ORDER BY projects.last_opened DESC`,
    );
    return stmt.all(videoPath) as Project[];
  } catch (error) {
    console.error("Error getting projects by video path:", error);
    return [];
  }
};

export const getProjectById = (id: number): Project | null => {
  try {
    const stmt = db.prepare("SELECT * FROM projects WHERE id = ?");
    return (stmt.get(id) as Project) || null;
  } catch (error) {
    console.error("Error getting project by id:", error);
    return null;
  }
};

// Table names are interpolated into SQL, so they must be one of UID_TABLES.
export const anyUidExists = (table: UidTable, uids: string[]): boolean => {
  if (!UID_TABLES.includes(table)) throw new Error(`Unknown uid table: ${table}`);
  if (uids.length === 0) return false;
  const placeholders = uids.map(() => "?").join(", ");
  return db.prepare(`SELECT 1 FROM ${table} WHERE uid IN (${placeholders}) LIMIT 1`).get(...uids) !== undefined;
};

export const getProjectIdByUid = (uid: string): number | null =>
  (db.prepare("SELECT id FROM projects WHERE uid = ?").get(uid) as { id: number } | undefined)?.id ?? null;

export const saveShareSnapshot = (snapshot: NewShareSnapshot): void => saveShareSnapshotRow(db, snapshot);

/** For use inside inProjectTransaction, so the snapshot commits or rolls back with the rows. */
export const insertShareSnapshotInTransaction = (snapshot: NewShareSnapshot): void =>
  insertShareSnapshot(db, snapshot);

export const getShareSnapshotById = (id: string) => getShareSnapshot(db, id);

/** Runs a reviewed merge and saves the 'received' snapshot in one transaction; shareApply.ts does the work. */
export const applyShareMerge = (
  projectId: number, plan: MergePlan, files: MergeFiles, snapshot: { id: string; data: string } | null,
  check: () => void,
  afterOps?: () => void,
) => applyMerge(db, projectId, plan, files, snapshot, check, afterOps);

/** The rows a session of this project is built from. */
export const getSessionSource = (projectId: number) => readSessionSource(db, projectId);

/** The id of the last share this project came in with, or null. */
export const latestReceivedShareId = (projectId: number): string | null =>
  latestReceivedSnapshot(db, projectId)?.id ?? null;

export const getProjects = (): Project[] => {
  try {
    const stmt = db.prepare("SELECT * FROM projects ORDER BY last_opened DESC");
    return stmt.all() as Project[];
  } catch (error) {
    console.error("Error getting projects:", error);
    return [];
  }
};

export const renameProject = (id: number, name: string): boolean =>
  db.prepare("UPDATE projects SET name = ? WHERE id = ?").run(name, id).changes === 1;

export const updateProjectLastOpened = (projectId: number): void => {
  try {
    const stmt = db.prepare(
      "UPDATE projects SET last_opened = STRFTIME('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?",
    );
    stmt.run(projectId);
  } catch (error) {
    console.error("Error updating project last opened:", error);
  }
};

// Every project on the old path is moved: they share one file, so a missing
// file is missing for all of them.
export const relinkVideoPath = (
  oldVideoPath: string,
  newVideoPath: string,
  newVideoName: string,
): number => {
  try {
    return db.transaction(() =>
      relinkVideoRows(db, oldVideoPath, newVideoPath, newVideoName))();
  } catch (error) {
    console.error("Error updating project video path:", error);
    throw error;
  }
};

export const deleteProject = (id: number): void => {
  try {
    // This will also delete all associated clips due to CASCADE
    const stmt = db.prepare("DELETE FROM projects WHERE id = ?");
    stmt.run(id);
  } catch (error) {
    console.error("Error deleting project:", error);
    throw error;
  }
};

// Category operations
export const getCategories = (projectId: number): Category[] => {
  try {
    const stmt = db.prepare(`
      SELECT * FROM categories 
      WHERE project_id = ?
      ORDER BY parent_id ASC, name ASC
    `);
    return stmt.all(projectId) as Category[];
  } catch (error) {
    console.error("Error getting categories:", error);
    return [];
  }
};

export const getCategoriesHierarchical = (
  projectId: number,
): (Category & {
  children?: Category[];
})[] => {
  try {
    const allCategories = getCategories(projectId);
    const childrenByParent = new Map<number, Category[]>();
    const parentCategories: Category[] = [];
    for (const cat of allCategories) {
      if (!cat.parent_id) {
        parentCategories.push(cat);
      } else {
        const list = childrenByParent.get(cat.parent_id);
        if (list) list.push(cat);
        else childrenByParent.set(cat.parent_id, [cat]);
      }
    }

    return parentCategories.map((parent) => ({
      ...parent,
      children: (parent.id !== undefined && childrenByParent.get(parent.id)) || [],
    }));
  } catch (error) {
    console.error("Error getting hierarchical categories:", error);
    return [];
  }
};

export const createCategory = (
  category: Omit<Category, "id" | "uid" | "created_at" | "updated_at">,
  uid: string = randomUUID(),
): Category => {
  try {
    const stmt = db.prepare(`
      INSERT INTO categories (name, color, description, parent_id, project_id, uid, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(
      category.name,
      category.color,
      category.description || null,
      category.parent_id || null,
      category.project_id,
      uid,
    );

    const createdAt = new Date().toISOString();
    return {
      id: result.lastInsertRowid as number,
      ...category,
      uid,
      created_at: createdAt,
      updated_at: createdAt,
    };
  } catch (error) {
    console.error("Error creating category:", error);
    throw error;
  }
};

// Category preset operations
export const savePreset = (
  presetName: string,
  categories: Category[],
): void => {
  try {
    // First, delete any existing preset with this name
    db.prepare("DELETE FROM category_presets WHERE preset_name = ?").run(
      presetName,
    );

    // Insert categories as preset
    const stmt = db.prepare(`
      INSERT INTO category_presets (preset_name, category_name, color, description, parent_name, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    categories.forEach((category, index) => {
      // Find parent name if exists
      let parentName = null;
      if (category.parent_id) {
        const parent = categories.find((c) => c.id === category.parent_id);
        parentName = parent?.name || null;
      }

      stmt.run(
        presetName,
        category.name,
        category.color,
        category.description || null,
        parentName,
        index,
      );
    });
  } catch (error) {
    console.error("Error saving preset:", error);
    throw error;
  }
};

export const loadPreset = (presetName: string): CategoryPreset[] => {
  try {
    const stmt = db.prepare(`
      SELECT * FROM category_presets 
      WHERE preset_name = ? 
      ORDER BY sort_order, category_name
    `);
    return stmt.all(presetName) as CategoryPreset[];
  } catch (error) {
    console.error("Error loading preset:", error);
    return [];
  }
};

export const getPresets = (): string[] => {
  try {
    const stmt = db.prepare(`
      SELECT DISTINCT preset_name FROM category_presets 
      ORDER BY preset_name
    `);
    return stmt.all().map((row: any) => row.preset_name);
  } catch (error) {
    console.error("Error getting presets:", error);
    return [];
  }
};

export const deletePreset = (presetName: string): void => {
  try {
    db.prepare("DELETE FROM category_presets WHERE preset_name = ?").run(
      presetName,
    );
  } catch (error) {
    console.error("Error deleting preset:", error);
    throw error;
  }
};

export const importPresetToProject = async (
  presetName: string,
  projectId: number,
): Promise<void> => {
  try {
    // Clear existing categories for the project
    clearProjectCategories(projectId);

    // Load preset data
    const presetCategories = loadPreset(presetName);

    // Create categories from preset, handling parent-child relationships
    const categoryMap = new Map<string, number>(); // preset name -> new category ID

    // First pass: Create parent categories
    for (const presetCat of presetCategories.filter((c) => !c.parent_name)) {
      const newCategory = createCategory({
        name: presetCat.category_name,
        color: presetCat.color,
        description: presetCat.description,
        project_id: projectId,
      });
      categoryMap.set(presetCat.category_name, newCategory.id!);
    }

    // Second pass: Create child categories
    for (const presetCat of presetCategories.filter((c) => c.parent_name)) {
      const parentId = categoryMap.get(presetCat.parent_name!);
      if (parentId) {
        const newCategory = createCategory({
          name: presetCat.category_name,
          color: presetCat.color,
          description: presetCat.description,
          parent_id: parentId,
          project_id: projectId,
        });
        categoryMap.set(presetCat.category_name, newCategory.id!);
      }
    }
  } catch (error) {
    console.error("Error importing preset to project:", error);
    throw error;
  }
};

export const clearProjectCategories = (projectId: number): void => {
  try {
    const stmt = db.prepare("DELETE FROM categories WHERE project_id = ?");
    stmt.run(projectId);
  } catch (error) {
    console.error("Error clearing project categories:", error);
    throw error;
  }
};

export const updateCategory = (
  id: number,
  updates: Partial<Category>,
): void => {
  try {
    const fields = categoryUpdateFields(updates);
    if (fields.length === 0) return;

    const setClause = fields.map((field) => `${field} = ?`).join(", ");
    const values = fields.map((field) => updates[field as keyof Category]);

    const stmt = db.prepare(`UPDATE categories SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    stmt.run(...values, id);
  } catch (error) {
    console.error("Error updating category:", error);
    throw error;
  }
};

export const deleteCategory = (id: number): void => {
  try {
    const stmt = db.prepare("DELETE FROM categories WHERE id = ?");
    stmt.run(id);
  } catch (error) {
    console.error("Error deleting category:", error);
    throw error;
  }
};

// Player operations
export const getPlayers = (projectId: number): Player[] => {
  try {
    const stmt = db.prepare(`
      SELECT * FROM players
      WHERE project_id = ?
      ORDER BY name ASC
    `);
    return stmt.all(projectId) as Player[];
  } catch (error) {
    console.error("Error getting players:", error);
    return [];
  }
};

export const createPlayer = (
  player: Omit<Player, "id" | "uid" | "created_at" | "updated_at">,
  uid: string = randomUUID(),
): Player => {
  try {
    const stmt = db.prepare(`
      INSERT INTO players (name, number, project_id, uid, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(
      player.name,
      player.number || null,
      player.project_id,
      uid,
    );

    const createdAt = new Date().toISOString();
    return {
      id: result.lastInsertRowid as number,
      ...player,
      uid,
      created_at: createdAt,
      updated_at: createdAt,
    };
  } catch (error) {
    console.error("Error creating player:", error);
    throw error;
  }
};

export const updatePlayer = (id: number, updates: Partial<Player>): void => {
  try {
    // Allowlist updatable columns: column names are interpolated into SQL,
    // so they must never come from arbitrary caller keys.
    const allowed: (keyof Player)[] = ["name", "number"];
    const fields = allowed.filter((key) => key in updates);
    if (fields.length === 0) return;

    const setClause = fields.map((field) => `${field} = ?`).join(", ");
    const values = fields.map((field) => updates[field]);

    const stmt = db.prepare(`UPDATE players SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    stmt.run(...values, id);
  } catch (error) {
    console.error("Error updating player:", error);
    throw error;
  }
};

export const deletePlayer = (id: number): void => {
  try {
    const stmt = db.prepare("DELETE FROM players WHERE id = ?");
    stmt.run(id);
  } catch (error) {
    console.error("Error deleting player:", error);
    throw error;
  }
};

const migrateAnnotationColumns = () => {
  try {
    const columns = db.prepare("PRAGMA table_info(annotations)").all() as Array<{
      name: string;
    }>;
    const has = (name: string) => columns.some((col) => col.name === name);

    if (!has("display_seconds")) {
      db.exec("ALTER TABLE annotations ADD COLUMN display_seconds REAL");
      console.log("Added display_seconds column to annotations");
    }
    if (!has("pause_playback")) {
      db.exec(
        "ALTER TABLE annotations ADD COLUMN pause_playback INTEGER NOT NULL DEFAULT 0",
      );
      console.log("Added pause_playback column to annotations");
    }
  } catch (error) {
    console.error("Error migrating annotation columns:", error);
  }
};

// The UI offers 1-10 s. Anything outside a sane range falls back to the
// global setting rather than pinning a drawing on screen.
const MAX_DISPLAY_SECONDS = 60;
const toDisplaySeconds = (value: unknown): number | null =>
  typeof value === "number" && value > 0 && value <= MAX_DISPLAY_SECONDS
    ? value
    : null;

// Annotation operations (saved telestration drawings)
export const getAnnotations = (
  projectId: number,
  videoPath: string,
): Annotation[] => {
  try {
    const stmt = db.prepare(`
      SELECT * FROM annotations
      WHERE project_id = ? AND video_path = ?
      ORDER BY timestamp ASC
    `);
    return (stmt.all(projectId, videoPath) as Array<
      Omit<Annotation, "pause_playback"> & { pause_playback: number }
    >).map((row) => ({ ...row, pause_playback: row.pause_playback === 1 }));
  } catch (error) {
    console.error("Error getting annotations:", error);
    return [];
  }
};

export const createAnnotation = (
  annotation: Omit<Annotation, "id" | "uid" | "created_at" | "updated_at">,
  uid: string = randomUUID(),
): Annotation => {
  try {
    const displaySeconds = toDisplaySeconds(annotation.display_seconds);
    const stmt = db.prepare(`
      INSERT INTO annotations (project_id, video_path, timestamp, data, display_seconds, pause_playback, uid, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(
      annotation.project_id,
      annotation.video_path,
      annotation.timestamp,
      annotation.data,
      displaySeconds,
      annotation.pause_playback === true ? 1 : 0,
      uid,
    );

    const createdAt = new Date().toISOString();
    return {
      id: result.lastInsertRowid as number,
      ...annotation,
      display_seconds: displaySeconds,
      pause_playback: annotation.pause_playback === true,
      uid,
      created_at: createdAt,
      updated_at: createdAt,
    };
  } catch (error) {
    console.error("Error creating annotation:", error);
    throw error;
  }
};



export type AnnotationTiming = Pick<
  Annotation,
  "display_seconds" | "pause_playback"
>;

export const updateAnnotationTiming = (
  id: number,
  updates: AnnotationTiming,
): void => {
  try {
    const sets: string[] = [];
    const values: (number | null)[] = [];
    if ("display_seconds" in updates) {
      sets.push("display_seconds = ?");
      values.push(toDisplaySeconds(updates.display_seconds));
    }
    if ("pause_playback" in updates) {
      sets.push("pause_playback = ?");
      values.push(updates.pause_playback === true ? 1 : 0);
    }
    if (sets.length === 0) return;

    const stmt = db.prepare(`UPDATE annotations SET ${sets.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    stmt.run(...values, id);
  } catch (error) {
    console.error("Error updating annotation:", error);
    throw error;
  }
};

export const deleteAnnotation = (id: number): void => {
  try {
    const stmt = db.prepare("DELETE FROM annotations WHERE id = ?");
    stmt.run(id);
  } catch (error) {
    console.error("Error deleting annotation:", error);
    throw error;
  }
};

// Clip operations
export const getClips = (projectId?: number): Clip[] => {
  try {
    let stmt;
    if (projectId) {
      stmt = db.prepare(
        "SELECT * FROM clips WHERE project_id = ? ORDER BY created_at DESC",
      );
      return stmt.all(projectId) as Clip[];
    } else {
      stmt = db.prepare("SELECT * FROM clips ORDER BY created_at DESC");
      return stmt.all() as Clip[];
    }
  } catch (error) {
    console.error("Error getting clips:", error);
    return [];
  }
};

export const createClip = (
  clip: Omit<Clip, "id" | "uid" | "created_at" | "updated_at">,
  uid: string = randomUUID(),
): Clip => {
  try {
    const stmt = db.prepare(`
      INSERT INTO clips (project_id, video_path, output_path, thumbnail_path, start_time, end_time, duration, title, categories, players, quarter, court_x, court_y, notes, drawings_key, overlay_path, status, uid, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(
      clip.project_id,
      clip.video_path,
      clip.output_path,
      clip.thumbnail_path,
      clip.start_time,
      clip.end_time,
      clip.duration,
      clip.title,
      clip.categories,
      clip.players || "[]",
      clip.quarter || null,
      clip.court_x ?? null,
      clip.court_y ?? null,
      clip.notes || null,
      clip.drawings_key ?? null,
      clip.overlay_path ?? null,
      clip.status ?? null,
      uid,
    );

    const createdAt = new Date().toISOString();
    return {
      id: result.lastInsertRowid as number,
      ...clip,
      uid,
      created_at: createdAt,
      updated_at: createdAt,
    };
  } catch (error) {
    console.error("Error creating clip:", error);
    throw error;
  }
};

export const getClipById = (id: number): Clip | undefined =>
  db.prepare("SELECT * FROM clips WHERE id = ?").get(id) as Clip | undefined;

export const setClipDrawingsKey = (id: number, key: string): void => {
  db.prepare("UPDATE clips SET drawings_key = ? WHERE id = ?").run(key, id);
};

/** Gives a clip its first files. False when it was deleted, moved or got some during the cut. */
export const setClipFiles = (clip: Clip, outputPath: string, thumbnailPath: string): boolean =>
  db.prepare(
    `UPDATE clips SET output_path = ?, thumbnail_path = ?
     WHERE id = ? AND output_path = '' AND video_path = ? AND start_time = ? AND end_time = ?`
  ).run(outputPath, thumbnailPath, clip.id, clip.video_path, clip.start_time, clip.end_time).changes > 0;

/**
 * Columns a caller may set. `updateClip` interpolates field names into the SQL
 * string, and its `updates` argument arrives over IPC from the renderer, so the
 * set of names that can reach the query is closed here rather than trusted.
 *
 * The time columns are deliberately absent. Moving start_time or end_time
 * without re-cutting the file would leave the row describing a clip the video
 * on disk is not.
 */
const UPDATABLE_CLIP_COLUMNS: readonly string[] = [
  "title",
  "categories",
  "players",
  "quarter",
  "notes",
  "status",
  "court_x",
  "court_y",
];

export const updateClip = (id: number, updates: Partial<Clip>): void => {
  try {
    const fields = Object.keys(updates).filter((key) =>
      UPDATABLE_CLIP_COLUMNS.includes(key),
    );
    if (fields.length === 0) return;

    const setClause = fields.map((field) => `${field} = ?`).join(", ");
    const values = fields.map((field) => updates[field as keyof Clip]);

    const stmt = db.prepare(`UPDATE clips SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    stmt.run(...values, id);
  } catch (error) {
    console.error("Error updating clip:", error);
    throw error;
  }
};

export const deleteClip = (id: number): void => {
  try {
    const stmt = db.prepare("DELETE FROM clips WHERE id = ?");
    stmt.run(id);
  } catch (error) {
    console.error("Error deleting clip:", error);
    throw error;
  }
};


export const getKeyBindings = (): KeyBindings => {
  const rows = db.prepare("SELECT key, value FROM key_bindings").all() as {
    key: string;
    value: string;
  }[];

  return rows.reduce(
    (acc, row) => ({
      ...acc,
      [row.key]: row.value,
    }),
    { markInKey: "z", markOutKey: "m" } as KeyBindings,
  );
};

export const setKeyBinding = (key: keyof KeyBindings, value: string): void => {
  db.prepare("UPDATE key_bindings SET value = ? WHERE key = ?").run(value, key);
};

export const resetDatabase = () => {
  try {
    // Drop existing tables
    db.exec(`
      DROP TABLE IF EXISTS clips;
      DROP TABLE IF EXISTS categories;
    `);

    // Recreate tables and insert default data
    createTables();
    addPermanentIds(db);
    insertDefaultCategories();
    console.log("Database reset complete");
  } catch (error) {
    console.error("Error resetting database:", error);
  }
};
