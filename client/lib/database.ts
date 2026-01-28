import { Platform } from "react-native";

interface SQLiteDatabase {
  execAsync: (sql: string) => Promise<void>;
  getAllAsync: <T>(sql: string, params?: unknown[]) => Promise<T[]>;
  getFirstAsync: <T>(sql: string, params?: unknown[]) => Promise<T | null>;
  runAsync: (sql: string, params?: unknown[]) => Promise<{ changes: number; lastInsertRowId: number }>;
  closeAsync: () => Promise<void>;
}

let db: SQLiteDatabase | null = null;

class WebMemoryDatabase implements SQLiteDatabase {
  private tables: Map<string, Map<string, Record<string, unknown>>> = new Map();
  private initialized = false;

  async execAsync(_sql: string): Promise<void> {
    this.initialized = true;
  }

  async getAllAsync<T>(sql: string, params?: unknown[]): Promise<T[]> {
    const match = sql.match(/FROM\s+(\w+)/i);
    if (!match) return [];
    const tableName = match[1].toLowerCase();
    const table = this.tables.get(tableName);
    if (!table) return [];
    
    let results = Array.from(table.values());
    
    if (params && params.length > 0 && sql.includes("WHERE")) {
      const whereClause = sql.slice(sql.toLowerCase().indexOf("where") + 5);
      const conditions = whereClause.split(/\bAND\b/i);
      let paramIndex = 0;
      
      for (const condition of conditions) {
        const colMatch = condition.match(/(\w+)\s*=\s*\?/i);
        if (colMatch && paramIndex < params.length) {
          const column = colMatch[1].toLowerCase();
          const value = params[paramIndex];
          results = results.filter(row => row[column] === value);
          paramIndex++;
        }
      }
    }
    
    return results as T[];
  }

  async getFirstAsync<T>(sql: string, params?: unknown[]): Promise<T | null> {
    const results = await this.getAllAsync<T>(sql, params);
    return results[0] || null;
  }

  async runAsync(sql: string, params?: unknown[]): Promise<{ changes: number; lastInsertRowId: number }> {
    const insertMatch = sql.match(/INSERT INTO\s+(\w+)/i);
    if (insertMatch && params) {
      const tableName = insertMatch[1].toLowerCase();
      if (!this.tables.has(tableName)) {
        this.tables.set(tableName, new Map());
      }
      const table = this.tables.get(tableName)!;
      const id = params[0] as string;
      
      const columnMatch = sql.match(/\(([^)]+)\)/);
      if (columnMatch) {
        const columns = columnMatch[1].split(",").map(c => c.trim().toLowerCase());
        const row: Record<string, unknown> = {};
        columns.forEach((col, i) => {
          row[col] = params[i];
        });
        table.set(id, row);
      }
      return { changes: 1, lastInsertRowId: table.size };
    }

    const updateMatch = sql.match(/UPDATE\s+(\w+)\s+SET/i);
    if (updateMatch && params) {
      const tableName = updateMatch[1].toLowerCase();
      const table = this.tables.get(tableName);
      if (table) {
        const whereMatch = sql.match(/WHERE\s+id\s*=\s*\?/i);
        if (whereMatch) {
          const id = params[params.length - 1] as string;
          const existing = table.get(id);
          if (existing) {
            const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/i);
            if (setMatch) {
              const setParts = setMatch[1].split(",");
              let paramIndex = 0;
              setParts.forEach(part => {
                const colMatch = part.trim().match(/(\w+)\s*=/i);
                if (colMatch) {
                  existing[colMatch[1].toLowerCase()] = params[paramIndex];
                  paramIndex++;
                }
              });
            }
            return { changes: 1, lastInsertRowId: 0 };
          }
        }
      }
    }

    const deleteMatch = sql.match(/DELETE FROM\s+(\w+)/i);
    if (deleteMatch && params) {
      const tableName = deleteMatch[1].toLowerCase();
      const table = this.tables.get(tableName);
      if (table) {
        const id = params[0] as string;
        const deleted = table.delete(id);
        return { changes: deleted ? 1 : 0, lastInsertRowId: 0 };
      }
    }

    return { changes: 0, lastInsertRowId: 0 };
  }

  async closeAsync(): Promise<void> {
    this.tables.clear();
    this.initialized = false;
  }

  clearAll(): void {
    this.tables.clear();
  }

  getDataCounts(): { plans: number; markers: number } {
    return {
      plans: this.tables.get("plans")?.size || 0,
      markers: this.tables.get("markers")?.size || 0,
    };
  }
}

let webDb: WebMemoryDatabase | null = null;

type SQLiteBindValue = string | number | null | boolean | Uint8Array;

class NativeDatabaseWrapper implements SQLiteDatabase {
  constructor(private nativeDb: Awaited<ReturnType<typeof import("expo-sqlite").openDatabaseAsync>>) {}
  
  async execAsync(sql: string): Promise<void> {
    await this.nativeDb.execAsync(sql);
  }
  
  async getAllAsync<T>(sql: string, params?: unknown[]): Promise<T[]> {
    return this.nativeDb.getAllAsync<T>(sql, (params || []) as SQLiteBindValue[]);
  }
  
  async getFirstAsync<T>(sql: string, params?: unknown[]): Promise<T | null> {
    return this.nativeDb.getFirstAsync<T>(sql, (params || []) as SQLiteBindValue[]);
  }
  
  async runAsync(sql: string, params?: unknown[]): Promise<{ changes: number; lastInsertRowId: number }> {
    const result = await this.nativeDb.runAsync(sql, (params || []) as SQLiteBindValue[]);
    return { changes: result.changes, lastInsertRowId: result.lastInsertRowId };
  }
  
  async closeAsync(): Promise<void> {
    await this.nativeDb.closeAsync();
  }
}

export const getDatabase = async (): Promise<SQLiteDatabase> => {
  if (db) return db;
  
  if (Platform.OS === "web") {
    if (!webDb) {
      webDb = new WebMemoryDatabase();
      await webDb.execAsync("");
    }
    db = webDb;
    return db;
  }
  
  const SQLite = await import("expo-sqlite");
  const nativeDb = await SQLite.openDatabaseAsync("electroplan.db");
  const wrapper = new NativeDatabaseWrapper(nativeDb);
  await initDatabase(wrapper);
  db = wrapper;
  return db;
};

const initDatabase = async (database: SQLiteDatabase): Promise<void> => {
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
