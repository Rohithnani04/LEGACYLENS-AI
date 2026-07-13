/**
 * Analysis Progress API Route
 * GET /api/projects/:id/analyze/progress - Get real-time analysis progress
 */

import { NextRequest, NextResponse } from 'next/server';
import { analysisProgress } from '@/lib/services/analysis-progress';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;

  try {
    const progress = analysisProgress.get(projectId);

    if (!progress) {
      return NextResponse.json({
        success: false,
        error: 'No analysis in progress',
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      progress: {
        totalFiles: progress.totalFiles,
        analyzedFiles: progress.analyzedFiles,
        currentFile: progress.currentFile,
        status: progress.status,
        error: progress.error,
        percent: progress.totalFiles > 0 
          ? Math.round((progress.analyzedFiles / progress.totalFiles) * 100)
          : 0,
      },
    });

  } catch (error: any) {
    console.error(`❌ GET /api/projects/${projectId}/analyze/progress error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch progress',
      },
      { status: 500 }
    );
  }
}

// Made with Bob