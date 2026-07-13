/**
 * SQLite Graph Operations
 * 
 * Provides graph database operations for dependency visualization.
 * Stores nodes and edges in SQLite tables.
 */

import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), '..', 'database', 'legacylens.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

/**
 * Graph builder operations
 */
export const graphBuilder = {
  /**
   * Create a program node
   */
  createProgram(
    projectId: string,
    nodeId: string,
    name: string,
    type: string,
    complexity: number,
    loc: number
  ) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_nodes (id, project_id, name, type, complexity, loc)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    return stmt.run(nodeId, projectId, name, type, complexity, loc);
  },

  /**
   * Create a copybook node
   */
  createCopybook(projectId: string, nodeId: string, name: string, type: string) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_nodes (id, project_id, name, type)
      VALUES (?, ?, ?, ?)
    `);
    
    return stmt.run(nodeId, projectId, name, type);
  },

  /**
   * Create a JCL node
   */
  createJCL(projectId: string, nodeId: string, name: string, type: string) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_nodes (id, project_id, name, type)
      VALUES (?, ?, ?, ?)
    `);
    
    return stmt.run(nodeId, projectId, name, type);
  },

  /**
   * Create a data file node
   */
  createDataFile(projectId: string, nodeId: string, name: string, type: string) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_nodes (id, project_id, name, type)
      VALUES (?, ?, ?, ?)
    `);
    
    return stmt.run(nodeId, projectId, name, type);
  },

  /**
   * Create a CALLS relationship
   */
  createCallsRelationship(projectId: string, fromId: string, toId: string) {
    const db = getDb();
    const id = `edge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_edges (id, project_id, source_id, target_id, type)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    return stmt.run(id, projectId, fromId, toId, 'CALLS');
  },

  /**
   * Create an INCLUDES relationship
   */
  createIncludesRelationship(projectId: string, fromId: string, toId: string) {
    const db = getDb();
    const id = `edge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_edges (id, project_id, source_id, target_id, type)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    return stmt.run(id, projectId, fromId, toId, 'INCLUDES');
  },

  /**
   * Create an EXECUTES relationship
   */
  createExecutesRelationship(projectId: string, fromId: string, toId: string) {
    const db = getDb();
    const id = `edge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_edges (id, project_id, source_id, target_id, type)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    return stmt.run(id, projectId, fromId, toId, 'EXECUTES');
  },

  /**
   * Create a READS relationship
   */
  createReadsRelationship(projectId: string, fromId: string, toId: string) {
    const db = getDb();
    const id = `edge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_edges (id, project_id, source_id, target_id, type)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    return stmt.run(id, projectId, fromId, toId, 'READS');
  },

  /**
   * Create a WRITES relationship
   */
  createWritesRelationship(projectId: string, fromId: string, toId: string) {
    const db = getDb();
    const id = `edge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO graph_edges (id, project_id, source_id, target_id, type)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    return stmt.run(id, projectId, fromId, toId, 'WRITES');
  },
  /**
   * Get all nodes for a project
   */
  getProjectNodes(projectId: string) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM graph_nodes WHERE project_id = ?');
    return stmt.all(projectId);
  },

  /**
   * Get all edges for a project
   */
  getProjectEdges(projectId: string) {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM graph_edges WHERE project_id = ?');
    return stmt.all(projectId);
  },

  /**
   * Get full graph data for a project
   */
  getProjectGraph(projectId: string) {
    return {
      nodes: this.getProjectNodes(projectId),
      edges: this.getProjectEdges(projectId),
    };
  },
};

/**
 * Get all nodes for a project (standalone function for backward compatibility)
 */
export function getProjectNodes(projectId: string) {
  return graphBuilder.getProjectNodes(projectId);
}

/**
 * Get all edges for a project (standalone function for backward compatibility)
 */
export function getProjectEdges(projectId: string) {
  return graphBuilder.getProjectEdges(projectId);
}

/**
 * Get full graph data for a project (standalone function for backward compatibility)
 */
export function getProjectGraph(projectId: string) {
  return graphBuilder.getProjectGraph(projectId);
}

/**
 * Clear all graph data for a project
 */
export function clearProjectGraph(projectId: string) {
  const db = getDb();
  
  const deleteNodes = db.prepare('DELETE FROM graph_nodes WHERE project_id = ?');
  const deleteEdges = db.prepare('DELETE FROM graph_edges WHERE project_id = ?');
  
  deleteNodes.run(projectId);
  deleteEdges.run(projectId);
}

/**
 * Get node by ID
 */
export function getNode(projectId: string, nodeId: string) {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM graph_nodes WHERE project_id = ? AND id = ?');
  return stmt.get(projectId, nodeId);
}

/**
 * Get edges for a specific node
 */
export function getNodeEdges(projectId: string, nodeId: string) {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM graph_edges
    WHERE project_id = ? AND (source_id = ? OR target_id = ?)
  `);
  return stmt.all(projectId, nodeId, nodeId);
}

/**
 * Get dependencies for a node (outgoing edges)
 */
export function getNodeDependencies(projectId: string, nodeId: string) {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT e.*, n.*
    FROM graph_edges e
    JOIN graph_nodes n ON e.target_id = n.id AND e.project_id = n.project_id
    WHERE e.project_id = ? AND e.source_id = ?
  `);
  return stmt.all(projectId, nodeId);
}

/**
 * Get dependents for a node (incoming edges)
 */
export function getNodeDependents(projectId: string, nodeId: string) {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT e.*, n.*
    FROM graph_edges e
    JOIN graph_nodes n ON e.source_id = n.id AND e.project_id = n.project_id
    WHERE e.project_id = ? AND e.target_id = ?
  `);
  return stmt.all(projectId, nodeId);
}

// Made with Bob