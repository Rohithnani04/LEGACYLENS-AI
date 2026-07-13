/**
 * Projects API Routes
 * 
 * GET /api/projects - List all projects
 * POST /api/projects - Create new project
 */

import { NextRequest, NextResponse } from 'next/server';
import { createProject, getAllProjects, searchProjects } from '@/lib/services/project-service';
import { CreateProjectRequest } from '@/lib/types/project';

/**
 * GET /api/projects
 * List all projects with optional search
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q');

    let projects;
    if (query) {
      projects = await searchProjects(query);
    } else {
      projects = await getAllProjects();
    }

    return NextResponse.json({
      success: true,
      projects,
    });
  } catch (error: any) {
    console.error('❌ GET /api/projects error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch projects',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/projects
 * Create a new project
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreateProjectRequest = await request.json();

    // Validate request
    if (!body.name || body.name.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project name is required',
        },
        { status: 400 }
      );
    }

    if (body.name.length > 100) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project name must be less than 100 characters',
        },
        { status: 400 }
      );
    }

    const project = await createProject(body);

    return NextResponse.json(
      {
        success: true,
        project,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('❌ POST /api/projects error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to create project',
      },
      { status: 500 }
    );
  }
}

// Made with Bob
