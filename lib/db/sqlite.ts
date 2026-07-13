/**
 * SQLite Database Layer
 * 
 * Provides database operations for projects, files, and analysis.
 * Uses better-sqlite3 for synchronous SQLite operations.
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Database file location
const DB_PATH = path.join(process.cwd(), '..', 'database', 'legacylens.db');

// Ensure database directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database connection
let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    
    // Initialize schema if needed
    initializeSchema();
  }
  return db;
}

/**
 * Initialize database schema
 */
function initializeSchema() {
  const schemaPath = path.join(process.cwd(), '..', 'database', 'schema.sql');
  
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    const db = getDb();
    
    // Execute schema (split by semicolon and execute each statement)
    const statements = schema.split(';').filter(s => s.trim());
    for (const statement of statements) {
      try {
        db.exec(statement);
      } catch (error: any) {
        // Ignore "table already exists" errors
        if (!error.message.includes('already exists')) {
          console.error('Schema error:', error.message);
        }
      }
    }
  }
}

/**
 * Execute a query that returns rows
 */
function query<T = any>(sql: string, params: any[] = []): T[] {
  const db = getDb();
  const stmt = db.prepare(sql);
  return stmt.all(...params) as T[];
}

/**
 * Execute a query that returns a single row
 */
function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const db = getDb();
  const stmt = db.prepare(sql);
  return (stmt.get(...params) as T) || null;
}

/**
 * Execute a query that modifies data
 */
function execute(sql: string, params: any[] = []): Database.RunResult {
  const db = getDb();
  const stmt = db.prepare(sql);
  return stmt.run(...params);
}

/**
 * Project database operations
 */
export const projectDb = {
  create(id: string, name: string, description?: string) {
    return execute(
      'INSERT INTO projects (id, name, description, status, created_at) VALUES (?, ?, ?, ?, datetime(\'now\'))',
      [id, name, description || '', 'uploaded']
    );
  },

  getById(id: string) {
    return queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  },

  getAll() {
    return query('SELECT * FROM projects ORDER BY created_at DESC');
  },

  updateStatus(id: string, status: string) {
    return execute(
      'UPDATE projects SET status = ?, updated_at = datetime(\'now\') WHERE id = ?',
      [status, id]
    );
  },

  updateName(id: string, name: string) {
    return execute(
      'UPDATE projects SET name = ?, updated_at = datetime(\'now\') WHERE id = ?',
      [name, id]
    );
  },

  update(id: string, data: any) {
    const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
    const values = Object.values(data);
    return execute(
      `UPDATE projects SET ${fields}, updated_at = datetime('now') WHERE id = ?`,
      [...values, id]
    );
  },

  delete(id: string) {
    return execute('DELETE FROM projects WHERE id = ?', [id]);
  },
};

/**
 * File database operations
 */
export const fileDb = {
  create(data: {
    id: string;
    project_id: string;
    filename: string;
    file_path: string;
    file_type: string;
    file_size: number;
    lines_of_code?: number;
    code_lines?: number;
    blank_lines?: number;
    comment_lines?: number;
    complexity_score?: number;
    complexity_level?: string;
  }) {
    return execute(
      `INSERT INTO files (
        id, project_id, filename, file_path, file_type, size_bytes,
        lines_of_code, code_lines, blank_lines, comment_lines,
        complexity_score, complexity_level, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        data.id,
        data.project_id,
        data.filename,
        data.file_path,
        data.file_type,
        data.file_size,
        data.lines_of_code || 0,
        data.code_lines || 0,
        data.blank_lines || 0,
        data.comment_lines || 0,
        data.complexity_score || 0,
        data.complexity_level || 'low',
      ]
    );
  },

  getById(id: string) {
    return queryOne('SELECT * FROM files WHERE id = ?', [id]);
  },

  getByProjectId(projectId: string) {
    return query('SELECT * FROM files WHERE project_id = ?', [projectId]);
  },

  updateDescription(fileId: string, description: string) {
    return execute(
      "UPDATE files SET description = ?, analyzed_at = datetime('now') WHERE id = ?",
      [description, fileId]
    );
  },

  /**
   * Update file with detailed markdown
   */
  updateDetailedMarkdown(fileId: string, markdown: string) {
    return execute(
      "UPDATE files SET detailed_markdown = ?, analyzed_at = datetime('now') WHERE id = ?",
      [markdown, fileId]
    );
  },

  /**
   * Update file description and markdown together
   */
  updateDescriptionAndMarkdown(fileId: string, description: string, markdown: string) {
    return execute(
      "UPDATE files SET description = ?, detailed_markdown = ?, analyzed_at = datetime('now') WHERE id = ?",
      [description, markdown, fileId]
    );
  },

  /**
   * Update file description, markdown, and complexity together
   */
  updateDescriptionMarkdownAndComplexity(
    fileId: string,
    description: string,
    markdown: string,
    complexityScore: number,
    complexityLevel: string
  ) {
    return execute(
      `UPDATE files SET
        description = ?,
        detailed_markdown = ?,
        complexity_score = ?,
        complexity_level = ?,
        analyzed_at = datetime('now')
      WHERE id = ?`,
      [description, markdown, complexityScore, complexityLevel, fileId]
    );
  },

  deleteByProjectId(projectId: string) {
    return execute('DELETE FROM files WHERE project_id = ?', [projectId]);
  },
};

/**
 * Analysis database operations
 */
export const analysisDb = {
  create(projectId: string) {
    const id = `analysis_${Date.now()}`;
    execute(
      `INSERT INTO analysis_results (
        id, project_id, status, started_at
      ) VALUES (?, ?, ?, datetime('now'))`,
      [id, projectId, 'in_progress']
    );
    return id;
  },

  getByProjectId(projectId: string) {
    return queryOne('SELECT * FROM analysis_results WHERE project_id = ? ORDER BY started_at DESC LIMIT 1', [projectId]);
  },

  update(id: string, data: any) {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.status) {
      updates.push('status = ?');
      values.push(data.status);
    }
    if (data.ica_analysis_id) {
      updates.push('ica_analysis_id = ?');
      values.push(data.ica_analysis_id);
    }
    if (data.summary) {
      updates.push('summary = ?');
      values.push(JSON.stringify(data.summary));
    }
    if (data.programs) {
      updates.push('programs = ?');
      values.push(JSON.stringify(data.programs));
    }
    if (data.dependencies) {
      updates.push('dependencies = ?');
      values.push(JSON.stringify(data.dependencies));
    }
    if (data.technical_debt) {
      updates.push('technical_debt = ?');
      values.push(JSON.stringify(data.technical_debt));
    }
    if (data.recommendations) {
      updates.push('recommendations = ?');
      values.push(JSON.stringify(data.recommendations));
    }
    if (data.implementation_guide) {
      updates.push('implementation_guide = ?');
      values.push(JSON.stringify(data.implementation_guide));
    }
    if (data.project_documentation) {
      updates.push('project_documentation = ?');
      values.push(data.project_documentation);
    }
    if (data.ica_rules_applied) {
      updates.push('ica_rules_applied = ?');
      values.push(JSON.stringify(data.ica_rules_applied));
    }
    if (data.error_message) {
      updates.push('error_message = ?');
      values.push(data.error_message);
    }
    if (data.completed_at) {
      updates.push('completed_at = ?');
      values.push(data.completed_at);
    }

    if (updates.length > 0) {
      return execute(
        `UPDATE analysis_results SET ${updates.join(', ')} WHERE id = ?`,
        [...values, id]
      );
    }
  },
};

/**
 * Cache database operations (simple key-value store)
 */
export const cacheDb = {
  set(key: string, value: any, ttl: number = 3600) {
    const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
    return execute(
      `INSERT OR REPLACE INTO ica_cache (cache_key, response, expires_at) VALUES (?, ?, ?)`,
      [key, JSON.stringify(value), expiresAt]
    );
  },

  get(key: string) {
    const result = queryOne<{ response: string; expires_at: string }>(
      'SELECT response, expires_at FROM ica_cache WHERE cache_key = ?',
      [key]
    );

    if (!result) return null;

    // Check if expired
    if (new Date(result.expires_at) < new Date()) {
      execute('DELETE FROM ica_cache WHERE cache_key = ?', [key]);
      return null;
    }

    return JSON.parse(result.response);
  },

  delete(key: string) {
    return execute('DELETE FROM ica_cache WHERE cache_key = ?', [key]);
  },

  clear() {
    return execute('DELETE FROM ica_cache');
  },

  clearExpired() {
    return execute('DELETE FROM ica_cache WHERE expires_at < datetime(\'now\')');
  },
};

// Made with Bob