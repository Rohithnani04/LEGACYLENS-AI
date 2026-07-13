/**
 * Technical Debt API Route
 * 
 * GET /api/projects/:id/debt - Get technical debt analysis and issues
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateProjectExists, getProjectAnalysis } from '@/lib/services/project-service';

/**
 * Technical debt issue
 */
interface DebtIssue {
  id: string;
  category: 'complexity' | 'security' | 'performance' | 'maintainability' | 'documentation';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  file: string;
  line?: number;
  recommendation: string;
  ica_rules?: string[];
}

/**
 * Debt summary by category
 */
interface DebtSummary {
  complexity: number;
  security: number;
  performance: number;
  maintainability: number;
  documentation: number;
}

/**
 * GET /api/projects/:id/debt
 * Get technical debt data from analysis results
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
          error: 'No analysis found for this project',
        },
        { status: 404 }
      );
    }

    // Parse technical debt from analysis
    const technicalDebt = analysis.technical_debt || {};

    // Extract issues from technical debt
    const issues: DebtIssue[] = [];
    
    if (technicalDebt.issues && Array.isArray(technicalDebt.issues)) {
      technicalDebt.issues.forEach((issue: any, index: number) => {
        issues.push({
          id: `issue-${index}`,
          category: issue.category || 'maintainability',
          severity: issue.severity || 'medium',
          title: issue.title || 'Technical debt issue',
          description: issue.description || '',
          file: issue.file || 'Unknown',
          line: issue.line,
          recommendation: issue.recommendation || 'Review and refactor',
          ica_rules: issue.ica_rules || [],
        });
      });
    }

    // Calculate summary by category
    const summary: DebtSummary = {
      complexity: 0,
      security: 0,
      performance: 0,
      maintainability: 0,
      documentation: 0,
    };

    issues.forEach(issue => {
      if (issue.category in summary) {
        summary[issue.category]++;
      }
    });

    // Sort issues by severity (critical > high > medium > low)
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    console.log(`📊 Technical debt retrieved: issues=${issues.length}`);

    return NextResponse.json({
      success: true,
      issues,
      summary,
      totalIssues: issues.length,
    });

  } catch (error: any) {
    console.error(`❌ GET /api/projects/${projectId}/debt error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch technical debt data',
      },
      { status: 500 }
    );
  }
}

// Made with Bob