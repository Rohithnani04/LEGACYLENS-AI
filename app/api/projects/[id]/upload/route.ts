/**
 * File Upload API Route
 *
 * POST /api/projects/:id/upload - Upload and process ZIP file
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  validateProjectExists,
  updateProjectStatus,
  addProjectFiles,
} from '@/lib/services/project-service';
import {
  processZipFile,
  validateZipFile,
  validateFileSize,
  readFileWithFallback,
} from '@/lib/services/file-processor';
import { analyzeFile } from '@/lib/utils/code-analyzer';
import path from 'path';

const MAX_UPLOAD_SIZE = parseInt(process.env.MAX_UPLOAD_SIZE || '104857600'); // 100MB
const UPLOAD_DIR = process.env.UPLOAD_DIR || '../database/uploads';

/**
 * POST /api/projects/:id/upload
 * Upload and process ZIP file containing mainframe code
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;

  try {

    // Validate project exists
    const exists = await validateProjectExists(projectId);
    if (!exists) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project not found',
        },
        { status: 404 }
      );
    }

    // Get form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          error: 'No file provided',
        },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.name.endsWith('.zip')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Only ZIP files are allowed',
        },
        { status: 400 }
      );
    }

    // Validate file size
    if (!validateFileSize(file.size, MAX_UPLOAD_SIZE)) {
      return NextResponse.json(
        {
          success: false,
          error: `File size exceeds maximum allowed size of ${MAX_UPLOAD_SIZE / 1024 / 1024}MB`,
        },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate ZIP file
    const zipValidation = validateZipFile(buffer);
    if (!zipValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: zipValidation.error || 'Invalid ZIP file',
        },
        { status: 400 }
      );
    }

    // Update project status
    await updateProjectStatus(projectId, 'uploading');

    console.log(`📤 Processing upload for project: ${projectId}`);
    console.log(`📦 File: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);

    // Process ZIP file
    const result = await processZipFile(buffer, projectId, UPLOAD_DIR);

    if (!result.success) {
      await updateProjectStatus(projectId, 'failed');
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to process ZIP file',
          errors: result.errors,
        },
        { status: 500 }
      );
    }

    console.log(`📊 Calculating LOC and complexity for ${result.files.length} files...`);

    // Calculate LOC and complexity for each file
    const filesWithMetrics = result.files.map(f => {
      const filePath = path.join(UPLOAD_DIR, projectId, f.path);
      const content = readFileWithFallback(filePath);
      const metrics = analyzeFile(f.filename, content, f.type);
      
      return {
        filename: f.filename,
        type: f.type,
        path: f.path,
        size: f.size,
        loc: metrics.loc,
        code_lines: metrics.code_lines,
        blank_lines: metrics.blank_lines,
        comment_lines: metrics.comment_lines,
        complexity: metrics.complexity,
        complexity_level: metrics.complexity_level,
      };
    });

    console.log(`✅ Metrics calculated for all files`);

    // Store file metadata with metrics in database
    await addProjectFiles(
      projectId,
      filesWithMetrics.map(f => ({
        filename: f.filename,
        type: f.type,
        path: f.path,
        size: f.size,
        loc: f.loc,
        code_lines: f.code_lines,
        blank_lines: f.blank_lines,
        comment_lines: f.comment_lines,
        complexity: f.complexity,
        complexity_level: f.complexity_level,
      }))
    );

    // Update project status
    await updateProjectStatus(projectId, 'uploaded');

    console.log(`✅ Upload complete for project: ${projectId}`);

    // Calculate summary statistics
    const totalLOC = filesWithMetrics.reduce((sum, f) => sum + f.loc, 0);
    const totalCodeLines = filesWithMetrics.reduce((sum, f) => sum + f.code_lines, 0);
    const avgComplexity = Math.round(
      filesWithMetrics.reduce((sum, f) => sum + f.complexity, 0) / filesWithMetrics.length
    );

    return NextResponse.json({
      success: true,
      fileCount: result.files.length,
      files: filesWithMetrics.map(f => ({
        filename: f.filename,
        type: f.type,
        size: f.size,
        loc: f.loc,
        code_lines: f.code_lines,
        complexity: f.complexity,
        complexity_level: f.complexity_level,
      })),
      stats: {
        ...result.stats,
        total_loc: totalLOC,
        total_code_lines: totalCodeLines,
        average_complexity: avgComplexity,
      },
      errors: result.errors,
    });

  } catch (error: any) {
    console.error(`❌ POST /api/projects/${projectId}/upload error:`, error);

    // Update project status to failed
    try {
      await updateProjectStatus(projectId, 'failed');
    } catch (statusError) {
      console.error('Failed to update project status:', statusError);
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to upload file',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/projects/:id/upload
 * Get upload configuration
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await context.params;

  return NextResponse.json({
    maxSize: MAX_UPLOAD_SIZE,
    maxSizeMB: MAX_UPLOAD_SIZE / 1024 / 1024,
    allowedTypes: ['.zip'],
    supportedFileTypes: ['COBOL', 'JCL', 'SAS', 'COPYBOOK', 'DATA', 'PROC'],
  });
}

// Made with Bob
