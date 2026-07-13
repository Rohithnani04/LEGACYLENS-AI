/**
 * Project Documentation API Route
 *
 * GET /api/projects/:id/documentation - Get project-level documentation
 */

import { NextRequest, NextResponse } from 'next/server';
import { getProjectAnalysis } from '@/lib/services/project-service';

/**
 * GET /api/projects/:id/documentation
 * Retrieve comprehensive project documentation
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await context.params;

    // Get analysis results which contain project documentation
    const analysis = await getProjectAnalysis(projectId);

    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: 'No analysis found for this project',
        },
        { status: 404 }
      );
    }

    // Check if project documentation exists
    if (!analysis.project_documentation) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project documentation not yet generated. Please run analysis first.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      documentation: analysis.project_documentation,
      generated_at: analysis.completed_at,
    });
  } catch (error: any) {
    console.error('Error fetching project documentation:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch project documentation',
      },
      { status: 500 }
    );
  }
}

// Made with Bob
