/**
 * Compliance Checklist API Route
 * 
 * PATCH /api/projects/:id/compliance - Update compliance checklist progress
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateProjectExists, getProjectAnalysis } from '@/lib/services/project-service';
import { analysisDb } from '@/lib/db/sqlite';

/**
 * PATCH /api/projects/:id/compliance
 * Update compliance checklist item status
 */
export async function PATCH(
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

    // Get analysis results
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

    // Parse request body
    const body = await request.json();
    const { itemId, completed } = body;

    if (typeof itemId !== 'string' || typeof completed !== 'boolean') {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request body. Expected { itemId: string, completed: boolean }',
        },
        { status: 400 }
      );
    }

    // Parse implementation guide
    let implementationGuide: any;
    try {
      implementationGuide = typeof analysis.implementation_guide === 'string'
        ? JSON.parse(analysis.implementation_guide)
        : analysis.implementation_guide;
    } catch (parseError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to parse implementation guide',
        },
        { status: 500 }
      );
    }

    if (!implementationGuide || !implementationGuide.ica_compliance) {
      return NextResponse.json(
        {
          success: false,
          error: 'No compliance checklist found',
        },
        { status: 404 }
      );
    }

    // Update the specific checklist item
    const checklist = implementationGuide.ica_compliance.compliance_checklist;
    const itemIndex = checklist.findIndex((item: any) => item.rule_id === itemId);

    if (itemIndex === -1) {
      return NextResponse.json(
        {
          success: false,
          error: 'Checklist item not found',
        },
        { status: 404 }
      );
    }

    // Update the completed status
    checklist[itemIndex].completed = completed;

    // Save back to database
    analysisDb.update(analysis.id, {
      implementation_guide: implementationGuide,
    });

    console.log(`✅ Updated compliance item ${itemId} to ${completed ? 'completed' : 'incomplete'} for project ${projectId}`);

    return NextResponse.json({
      success: true,
      itemId,
      completed,
    });

  } catch (error: any) {
    console.error(`❌ PATCH /api/projects/${projectId}/compliance error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to update compliance checklist',
      },
      { status: 500 }
    );
  }
}

// Made with Bob