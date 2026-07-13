/**
 * File Processing Service
 * 
 * Handles ZIP extraction, file categorization, and validation.
 * Supports COBOL, JCL, SAS, Copybooks, and other mainframe file types.
 */

import AdmZip from 'adm-zip';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { FileType } from '@/lib/types/project';

export interface ProcessedFile {
  id: string;
  filename: string;
  type: FileType;
  path: string;
  size: number;
  content: string;
}

export interface FileProcessingResult {
  success: boolean;
  files: ProcessedFile[];
  stats: {
    totalFiles: number;
    totalSize: number;
    filesByType: Record<FileType, number>;
  };
  errors: string[];
}

/**
 * File type detection based on extension and content
 */
export function detectFileType(filename: string, content?: string): FileType {
  const ext = path.extname(filename).toLowerCase();
  const basename = path.basename(filename).toUpperCase();

  // COBOL files
  if (['.cbl', '.cob', '.cobol'].includes(ext)) {
    return 'COBOL';
  }

  // JCL files
  if (['.jcl', '.jcl'].includes(ext) || basename.startsWith('JCL')) {
    return 'JCL';
  }

  // SAS files
  if (['.sas'].includes(ext)) {
    return 'SAS';
  }

  // Copybooks (common extensions and naming patterns)
  if (['.cpy', '.copy', '.inc'].includes(ext) || 
      basename.includes('COPY') || 
      basename.includes('CPY')) {
    return 'COPYBOOK';
  }

  // PROC files
  if (['.proc', '.prc'].includes(ext) || basename.includes('PROC')) {
    return 'PROC';
  }

  // Data files
  if (['.dat', '.data'].includes(ext)) {
    return 'DATA';
  }

  // Document files
  if (['.md', '.doc', '.docx', '.pdf', '.txt', '.rtf', '.odt'].includes(ext)) {
    return 'DOCUMENT';
  }

  // Content-based detection for files without clear extensions
  if (content) {
    // Check for COBOL indicators
    if (content.includes('IDENTIFICATION DIVISION') || 
        content.includes('PROCEDURE DIVISION') ||
        content.match(/^\s{6}\d/m)) {
      return 'COBOL';
    }

    // Check for JCL indicators
    if (content.match(/^\/\//m) || content.includes('//JOB')) {
      return 'JCL';
    }

    // Check for SAS indicators
    if (content.includes('DATA ') && content.includes('RUN;')) {
      return 'SAS';
    }
  }

  return 'UNKNOWN';
}

/**
 * Validate file size
 */
export function validateFileSize(size: number, maxSize: number = 104857600): boolean {
  return size > 0 && size <= maxSize;
}

/**
 * Validate ZIP file
 */
export function validateZipFile(buffer: Buffer): { valid: boolean; error?: string } {
  try {
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();

    if (entries.length === 0) {
      return { valid: false, error: 'ZIP file is empty' };
    }

    return { valid: true };
  } catch (error: any) {
    return { valid: false, error: `Invalid ZIP file: ${error.message}` };
  }
}

/**
 * Extract and process ZIP file
 */
export async function processZipFile(
  zipBuffer: Buffer,
  projectId: string,
  uploadDir: string
): Promise<FileProcessingResult> {
  const errors: string[] = [];
  const files: ProcessedFile[] = [];
  const filesByType: Record<FileType, number> = {
    COBOL: 0,
    JCL: 0,
    SAS: 0,
    COPYBOOK: 0,
    DATA: 0,
    PROC: 0,
    DOCUMENT: 0,
    UNKNOWN: 0,
  };

  try {
    // Create project directory
    const projectDir = path.join(uploadDir, projectId);
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }

    // Extract ZIP
    const zip = new AdmZip(zipBuffer);
    const entries = zip.getEntries();

    console.log(`📦 Extracting ${entries.length} files from ZIP...`);

    for (const entry of entries) {
      // Skip directories and hidden files
      if (entry.isDirectory || entry.entryName.startsWith('.') || entry.entryName.includes('/__MACOSX/')) {
        continue;
      }

      try {
        // Extract file content
        const content = entry.getData().toString('utf8');
        
        // Detect file type
        const fileType = detectFileType(entry.entryName, content);
        
        // Generate unique file ID
        const fileId = uuidv4();
        
        // Create file path (preserve directory structure)
        const relativePath = entry.entryName;
        const filePath = path.join(projectDir, relativePath);
        
        // Ensure directory exists
        const fileDir = path.dirname(filePath);
        if (!fs.existsSync(fileDir)) {
          fs.mkdirSync(fileDir, { recursive: true });
        }
        
        // Write file to disk
        fs.writeFileSync(filePath, content);
        
        // Add to processed files
        files.push({
          id: fileId,
          filename: path.basename(entry.entryName),
          type: fileType,
          path: relativePath,
          size: entry.header.size,
          content: content,
        });
        
        // Update stats
        filesByType[fileType]++;
        
      } catch (error: any) {
        errors.push(`Failed to process ${entry.entryName}: ${error.message}`);
        console.error(`❌ Error processing ${entry.entryName}:`, error);
      }
    }

    const totalSize = files.reduce((sum, file) => sum + file.size, 0);

    console.log(`✅ Processed ${files.length} files (${(totalSize / 1024 / 1024).toFixed(2)} MB)`);
    console.log('📊 Files by type:', filesByType);

    return {
      success: true,
      files,
      stats: {
        totalFiles: files.length,
        totalSize,
        filesByType,
      },
      errors,
    };

  } catch (error: any) {
    console.error('❌ ZIP processing failed:', error);
    return {
      success: false,
      files: [],
      stats: {
        totalFiles: 0,
        totalSize: 0,
        filesByType,
      },
      errors: [error.message],
    };
  }
}

/**
 * Read file content with encoding fallback
 * COBOL files may have non-UTF8 encoding (try EBCDIC fallback as per AGENTS.md)
 */
export function readFileWithFallback(filePath: string): string {
  try {
    // Try UTF-8 first
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    try {
      // Try Latin1 as fallback
      return fs.readFileSync(filePath, 'latin1');
    } catch (fallbackError) {
      console.error(`Failed to read file ${filePath}:`, fallbackError);
      throw new Error(`Unable to read file: ${filePath}`);
    }
  }
}

/**
 * Clean up project files
 */
export async function cleanupProjectFiles(projectId: string, uploadDir: string): Promise<void> {
  const projectDir = path.join(uploadDir, projectId);
  
  if (fs.existsSync(projectDir)) {
    fs.rmSync(projectDir, { recursive: true, force: true });
    console.log(`🗑️ Cleaned up files for project: ${projectId}`);
  }
}

/**
 * Get file statistics
 */
export function getFileStats(files: ProcessedFile[]): {
  totalLines: number;
  averageFileSize: number;
  largestFile: ProcessedFile | null;
} {
  if (files.length === 0) {
    return {
      totalLines: 0,
      averageFileSize: 0,
      largestFile: null,
    };
  }

  const totalLines = files.reduce((sum, file) => {
    return sum + file.content.split('\n').length;
  }, 0);

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const averageFileSize = totalSize / files.length;

  const largestFile = files.reduce((largest, file) => {
    return file.size > largest.size ? file : largest;
  }, files[0]);

  return {
    totalLines,
    averageFileSize,
    largestFile,
  };
}

// Made with Bob
