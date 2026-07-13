/**
 * Individual Project API Routes
 *
 * GET /api/projects/:id - Get project details
 * PATCH /api/projects/:id - Update project (rename)
 * DELETE /api/projects/:id - Delete project
 */

import { NextRequest, NextResponse } from 'next/server';
import { getProjectDetails, deleteProject, validateProjectExists, updateProjectName } from '@/lib/services/project-service';

/**
 * GET /api/projects/:id
 * Get project details with files and analysis
 */
export async function GET(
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

    const details = await getProjectDetails(projectId);

    return NextResponse.json({
      success: true,
      ...details,
    });
  } catch (error: any) {
    console.error(`❌ GET /api/projects/${projectId} error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch project details',
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/projects/:id
 * Update project (currently supports renaming)
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;

  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project name is required and must be a non-empty string',
        },
        { status: 400 }
      );
    }

    if (name.trim().length > 255) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project name must not exceed 255 characters',
        },
        { status: 400 }
      );
    }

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

    await updateProjectName(projectId, name.trim());

    return NextResponse.json({
      success: true,
      message: 'Project renamed successfully',
    });
  } catch (error: any) {
    console.error(`❌ PATCH /api/projects/${projectId} error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to update project',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/projects/:id
 * Delete project and all associated data
 */
export async function DELETE(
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

    await deleteProject(projectId);

    return NextResponse.json({
      success: true,
      message: 'Project deleted successfully',
    });
  } catch (error: any) {
    console.error(`❌ DELETE /api/projects/${projectId} error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to delete project',
      },
      { status: 500 }
    );
  }
}

// Made with Bob
