import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("electroplan.db");
  await initDatabase(db);
  return db;
};

const initDatabase = async (database: SQLite.SQLiteDatabase): Promise<void> => {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT,
      name TEXT NOT NULL,
      floor_name TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      page_count INTEGER NOT NULL DEFAULT 1,
      pdf_uri TEXT,
      image_uri TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS element_types (
      code TEXT PRIMARY KEY NOT NULL,
      system_code TEXT NOT NULL,
      name_key TEXT NOT NULL,
      status_flow TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      rules TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS markers (
      id TEXT PRIMARY KEY NOT NULL,
      plan_id TEXT NOT NULL,
      element_type_code TEXT NOT NULL,
      x REAL NOT NULL,
      y REAL NOT NULL,
      planned_x REAL,
      planned_y REAL,
      page_index INTEGER NOT NULL DEFAULT 0,
      status_code TEXT NOT NULL DEFAULT 'planned',
      code_human TEXT NOT NULL,
      assigned_to_user_id TEXT,
      deviation_flag INTEGER NOT NULL DEFAULT 0,
      deviation_note TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS marker_photos (
      id TEXT PRIMARY KEY NOT NULL,
      marker_id TEXT NOT NULL,
      uri TEXT NOT NULL,
      status_at_capture TEXT NOT NULL,
      caption TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (marker_id) REFERENCES markers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS problems (
      id TEXT PRIMARY KEY NOT NULL,
      marker_id TEXT NOT NULL,
      element_type_code TEXT NOT NULL,
      floor_name TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL,
      resolved_at TEXT,
      FOREIGN KEY (marker_id) REFERENCES markers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS local_events (
      id TEXT PRIMARY KEY NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL,
      email TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'WORKER',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_plans_project_id ON plans(project_id);
    CREATE INDEX IF NOT EXISTS idx_markers_plan_id ON markers(plan_id);
    CREATE INDEX IF NOT EXISTS idx_team_members_project_id ON team_members(project_id);
    CREATE INDEX IF NOT EXISTS idx_team_members_email ON team_members(email);
  `);

  // Migration: Add description column to projects table if it doesn't exist
  try {
    await database.execAsync(`
      ALTER TABLE projects ADD COLUMN description TEXT;
    `);
  } catch (e) {
    // Column already exists, ignore error
  }

  // Migration: Add image_uri column to plans table if it doesn't exist
  try {
    await database.execAsync(`
      ALTER TABLE plans ADD COLUMN image_uri TEXT;
    `);
  } catch (e) {
    // Column already exists, ignore error
  }

  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_markers_status ON markers(status_code);
    CREATE INDEX IF NOT EXISTS idx_markers_page_index ON markers(page_index);
    CREATE INDEX IF NOT EXISTS idx_marker_photos_marker_id ON marker_photos(marker_id);
    CREATE INDEX IF NOT EXISTS idx_problems_marker_id ON problems(marker_id);
    CREATE INDEX IF NOT EXISTS idx_problems_resolved ON problems(resolved_at);
    CREATE INDEX IF NOT EXISTS idx_local_events_synced ON local_events(synced_at);
  `);
};

export const closeDatabase = async (): Promise<void> => {
  if (db) {
    await db.closeAsync();
    db = null;
  }
};
