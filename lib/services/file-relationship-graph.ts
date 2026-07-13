/**
 * File Relationship Graph Builder
 * 
 * Builds dependency graph from file system structure and code parsing.
 * Does NOT require ICA Agent API - works with uploaded files directly.
 */

import { fileDb } from '@/lib/db/sqlite';
import { graphBuilder } from '@/lib/db/sqlite-graph';
import path from 'path';
import fs from 'fs';

const UPLOAD_DIR = process.env.UPLOAD_DIR || '../database/uploads';

interface FileRelationship {
  sourceFileId: string;
  targetFileName: string;
  type: 'INCLUDES' | 'CALLS' | 'EXECUTES';
}

/**
 * Extract COPY statements from COBOL code
 */
function extractCopyStatements(content: string): string[] {
  const copybooks: string[] = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    // Match COPY statements (various formats)
    // COPY ACCTMAST.
    // COPY 'ACCTMAST'.
    // COPY "ACCTMAST"
    const copyMatch = line.match(/\bCOPY\s+['"]?([A-Z0-9_-]+)['"]?\.?/i);
    if (copyMatch) {
      copybooks.push(copyMatch[1].toUpperCase());
    }
  }
  
  return [...new Set(copybooks)]; // Remove duplicates
}

/**
 * Extract CALL statements from COBOL code
 */
function extractCallStatements(content: string): string[] {
  const programs: string[] = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    // Match CALL statements
    // CALL 'INTCALC'
    // CALL "INTCALC"
    // CALL INTCALC
    const callMatch = line.match(/\bCALL\s+['"]?([A-Z0-9_-]+)['"]?/i);
    if (callMatch) {
      programs.push(callMatch[1].toUpperCase());
    }
  }
  
  return [...new Set(programs)]; // Remove duplicates
}

/**
 * Extract EXEC PGM= statements from JCL
 */
function extractJCLPrograms(content: string): string[] {
  const programs: string[] = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    // Match EXEC PGM= statements
    // //STEP1 EXEC PGM=TXNPROC
    const execMatch = line.match(/EXEC\s+PGM=([A-Z0-9_-]+)/i);
    if (execMatch) {
      programs.push(execMatch[1].toUpperCase());
    }
  }
  
  return [...new Set(programs)]; // Remove duplicates
}

/**
 * Read file content with fallback encoding
 */
function readFileContent(filePath: string): string {
  try {
    return fs.readFileSync(filePath, 'utf-8');
  } catch (error) {
    // Try with latin1 encoding for mainframe files
    try {
      return fs.readFileSync(filePath, 'latin1');
    } catch {
      console.error(`Failed to read file: ${filePath}`);
      return '';
    }
  }
}

/**
 * Find file by name (case-insensitive, with or without extension)
 */
function findFileByName(fileName: string, files: any[]): any | null {
  const nameUpper = fileName.toUpperCase();
  
  // Try exact match first
  let found = files.find(f => 
    f.filename.toUpperCase() === nameUpper ||
    f.filename.toUpperCase() === `${nameUpper}.cpy` ||
    f.filename.toUpperCase() === `${nameUpper}.cbl`
  );
  
  if (found) return found;
  
  // Try without extension
  const nameWithoutExt = nameUpper.replace(/\.(cpy|cbl|jcl|sas|proc)$/i, '');
  found = files.find(f => {
    const fileNameWithoutExt = f.filename.toUpperCase().replace(/\.(cpy|cbl|jcl|sas|proc)$/i, '');
    return fileNameWithoutExt === nameWithoutExt;
  });
  
  return found || null;
}

/**
 * Build file relationship graph from uploaded files
 */
export async function buildFileRelationshipGraph(projectId: string): Promise<{
  nodesCreated: number;
  edgesCreated: number;
}> {
  console.log(`📊 Building file relationship graph for project: ${projectId}`);
  
  // Get all files for the project
  const files = fileDb.getByProjectId(projectId);
  console.log(`📁 Found ${files.length} files`);
  
  let nodesCreated = 0;
  let edgesCreated = 0;
  
  // Create nodes for all files
  for (const file of files) {
    try {
      // Determine node type based on file type
      let nodeType: 'Program' | 'Copybook' | 'JCL' | 'DataFile' = 'DataFile';
      
      if (file.file_type === 'COBOL') {
        nodeType = 'Program';
      } else if (file.file_type === 'COPYBOOK') {
        nodeType = 'Copybook';
      } else if (file.file_type === 'JCL') {
        nodeType = 'JCL';
      } else if (file.file_type === 'DATA') {
        nodeType = 'DataFile';
      }
      
      // Create node
      if (nodeType === 'Program') {
        await graphBuilder.createProgram(
          projectId,
          file.id,
          file.filename,
          nodeType,
          file.complexity_score || 0,
          file.lines_of_code || 0
        );
      } else if (nodeType === 'Copybook') {
        await graphBuilder.createCopybook(projectId, file.id, file.filename, nodeType);
      } else if (nodeType === 'JCL') {
        await graphBuilder.createJCL(projectId, file.id, file.filename, nodeType);
      } else {
        await graphBuilder.createDataFile(projectId, file.id, file.filename, nodeType);
      }
      
      nodesCreated++;
      console.log(`✅ Created node: ${file.filename} (${nodeType})`);
    } catch (error: any) {
      console.error(`❌ Failed to create node for ${file.filename}:`, error.message);
    }
  }
  
  // Parse files and create relationships
  const relationships: FileRelationship[] = [];
  
  for (const file of files) {
    try {
      const filePath = path.join(UPLOAD_DIR, projectId, file.file_path);
      
      if (!fs.existsSync(filePath)) {
        console.warn(`⚠️ File not found: ${filePath}`);
        continue;
      }
      
      const content = readFileContent(filePath);
      
      // Parse COBOL files
      if (file.file_type === 'COBOL') {
        // Extract COPY statements (INCLUDES relationships)
        const copybooks = extractCopyStatements(content);
        for (const copybook of copybooks) {
          relationships.push({
            sourceFileId: file.id,
            targetFileName: copybook,
            type: 'INCLUDES',
          });
        }
        
        // Extract CALL statements (CALLS relationships)
        const programs = extractCallStatements(content);
        for (const program of programs) {
          relationships.push({
            sourceFileId: file.id,
            targetFileName: program,
            type: 'CALLS',
          });
        }
      }
      
      // Parse JCL files
      if (file.file_type === 'JCL') {
        // Extract EXEC PGM= statements (EXECUTES relationships)
        const programs = extractJCLPrograms(content);
        for (const program of programs) {
          relationships.push({
            sourceFileId: file.id,
            targetFileName: program,
            type: 'EXECUTES',
          });
        }
      }
    } catch (error: any) {
      console.error(`❌ Failed to parse ${file.filename}:`, error.message);
    }
  }
  
  console.log(`🔗 Found ${relationships.length} potential relationships`);
  
  // Create edges for relationships
  for (const rel of relationships) {
    try {
      const targetFile = findFileByName(rel.targetFileName, files);
      
      if (!targetFile) {
        console.warn(`⚠️ Target file not found: ${rel.targetFileName}`);
        continue;
      }
      
      // Create relationship based on type
      if (rel.type === 'INCLUDES') {
        await graphBuilder.createIncludesRelationship(projectId, rel.sourceFileId, targetFile.id);
      } else if (rel.type === 'CALLS') {
        await graphBuilder.createCallsRelationship(projectId, rel.sourceFileId, targetFile.id);
      } else if (rel.type === 'EXECUTES') {
        await graphBuilder.createExecutesRelationship(projectId, rel.sourceFileId, targetFile.id);
      }
      
      edgesCreated++;
      
      const sourceFile = files.find(f => f.id === rel.sourceFileId);
      console.log(`✅ Created edge: ${sourceFile?.filename} ${rel.type} ${targetFile.filename}`);
    } catch (error: any) {
      console.error(`❌ Failed to create edge:`, error.message);
    }
  }
  
  console.log(`🎉 Graph building complete: ${nodesCreated} nodes, ${edgesCreated} edges`);
  
  return { nodesCreated, edgesCreated };
}

// Made with Bob