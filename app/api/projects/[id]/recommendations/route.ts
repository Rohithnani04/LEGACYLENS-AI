/**
 * Recommendations API Route
 * 
 * GET /api/projects/:id/recommendations - Get modernization recommendations
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateProjectExists, getProjectAnalysis } from '@/lib/services/project-service';
import { generateImplementationGuide } from '@/lib/services/ica-recommendations';
import { ImplementationGuide } from '@/lib/types/implementation-guide';

/**
 * Modernization component recommendation
 */
interface ComponentRecommendation {
  id: string;
  name: string;
  currentTechnology: string;
  recommendedTechnology: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  effort: 'small' | 'medium' | 'large';
  rationale: string;
  ica_rules: string[];
}

/**
 * Migration phase
 */
interface MigrationPhase {
  phase: number;
  name: string;
  duration: string;
  components: string[];
  description: string;
}

/**
 * GET /api/projects/:id/recommendations
 * Get modernization recommendations from analysis results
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

    // Get analysis results
    const analysis = await getProjectAnalysis(projectId);
    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: 'No analysis found for this project. Please run analysis first.',
        },
        { status: 404 }
      );
    }

    // Check if recommendations exist
    if (!analysis.recommendations) {
      return NextResponse.json(
        {
          success: false,
          error: 'No recommendations available. Recommendations are generated during analysis.',
        },
        { status: 404 }
      );
    }

    // Parse recommendations from analysis (stored as JSON)
    let recommendations: any;
    try {
      recommendations = typeof analysis.recommendations === 'string'
        ? JSON.parse(analysis.recommendations)
        : analysis.recommendations;
    } catch (parseError) {
      console.error('Failed to parse recommendations:', parseError);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to parse recommendations data',
        },
        { status: 500 }
      );
    }

    console.log(`📊 Recommendations retrieved for project ${projectId}`);
    console.log(`   Strategy: ${recommendations.strategy}`);
    console.log(`   Components: ${recommendations.components?.length || 0}`);
    console.log(`   Roadmap phases: ${recommendations.roadmap?.length || 0}`);

    // Get implementation guide from analysis (generated during analysis phase)
    let implementationGuide: ImplementationGuide | null = null;
    
    if (analysis.implementation_guide) {
      try {
        implementationGuide = typeof analysis.implementation_guide === 'string'
          ? JSON.parse(analysis.implementation_guide)
          : analysis.implementation_guide;
        console.log('✅ Implementation guide loaded from analysis');
        console.log(`   Templates: ${implementationGuide?.code_templates?.length || 0}`);
        console.log(`   Compliance items: ${implementationGuide?.ica_compliance?.compliance_checklist?.length || 0}`);
      } catch (parseError) {
        console.error('Failed to parse implementation guide:', parseError);
      }
    } else {
      // Implementation guide not available - use default guide (no ICA Agent call here)
      console.log('📘 Implementation guide not found in analysis. Using default guide...');
      try {
        const { getDefaultImplementationGuide } = await import('@/lib/services/ica-recommendations');
        // Use default guide based on recommendations (no ICA Agent call)
        implementationGuide = getDefaultImplementationGuide(recommendations);
        
        console.log('✅ Default implementation guide generated');
        console.log(`   Templates: ${implementationGuide.code_templates?.length || 0}`);
        console.log(`   Compliance items: ${implementationGuide.ica_compliance?.compliance_checklist?.length || 0}`);
        console.log('ℹ️  Note: This is a default guide. For dynamic guide, re-run analysis.');
      } catch (guideError: any) {
        console.error('❌ Failed to generate default implementation guide:', guideError.message);
        // Continue without guide - it's optional
      }
    }

    // Return recommendations with implementation guide
    return NextResponse.json({
      success: true,
      strategy: recommendations.strategy || 'Replatforming',
      strategy_rationale: recommendations.strategy_rationale || 'Based on code analysis',
      components: recommendations.components || [],
      roadmap: recommendations.roadmap || [],
      target_architecture: recommendations.target_architecture || {
        style: 'Microservices',
        technologies: ['Java', 'Spring Boot', 'PostgreSQL'],
        deployment: 'Kubernetes',
      },
      implementation_guide: implementationGuide,
    });

  } catch (error: any) {
    console.error(`❌ GET /api/projects/${projectId}/recommendations error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch recommendations',
      },
      { status: 500 }
    );
  }
}

// Made with Bob