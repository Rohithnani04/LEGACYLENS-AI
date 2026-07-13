/**
 * GET /api/projects/:id/files/:fileId/markdown
 * Retrieve detailed markdown documentation for a specific file
 */

import { NextRequest, NextResponse } from 'next/server';
import { fileDb } from '@/lib/db/sqlite';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const { id: projectId, fileId } = await context.params;

    // Get file from database
    const file = await fileDb.getById(fileId);

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'File not found' },
        { status: 404 }
      );
    }

    // Verify file belongs to project
    if (file.project_id !== projectId) {
      return NextResponse.json(
        { success: false, error: 'File does not belong to this project' },
        { status: 403 }
      );
    }

    // Return markdown content
    return NextResponse.json({
      success: true,
      markdown: file.detailed_markdown || null,
      file: {
        id: file.id,
        filename: file.filename,
        file_type: file.file_type,
        file_path: file.file_path,
      },
    });
  } catch (error: any) {
    console.error('Error fetching file markdown:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// Made with Bob
