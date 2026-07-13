/**
 * Graph Data API Route
 *
 * GET /api/projects/:id/graph - Get dependency graph data for visualization
 * Uses SQLite instead of Neo4j for graph storage
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateProjectExists } from '@/lib/services/project-service';
import { graphBuilder } from '@/lib/db/sqlite-graph';

/**
 * Graph metadata
 */
interface GraphMetadata {
  totalNodes: number;
  totalEdges: number;
  nodeTypes: Record<string, number>;
  relationshipTypes: Record<string, number>;
}

/**
 * GET /api/projects/:id/graph
 * Get dependency graph data from SQLite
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

    // Get graph data from SQLite
    const { nodes, edges } = await graphBuilder.getProjectGraph(projectId);

    // Transform nodes: map database fields to expected format
    const transformedNodes = nodes.map((node: any) => ({
      id: node.id,
      label: node.name,
      type: node.type,
      complexity: node.complexity,
      linesOfCode: node.loc,
      properties: node.metadata ? JSON.parse(node.metadata) : {},
    }));

    // Transform edges: map source_id/target_id to source/target
    const transformedEdges = edges.map((edge: any) => ({
      source: edge.source_id,
      target: edge.target_id,
      type: edge.type,
      properties: edge.metadata ? JSON.parse(edge.metadata) : {},
    }));

    // Calculate metadata
    const nodeTypes: Record<string, number> = {};
    transformedNodes.forEach(node => {
      nodeTypes[node.type] = (nodeTypes[node.type] || 0) + 1;
    });

    const relationshipTypes: Record<string, number> = {};
    transformedEdges.forEach(edge => {
      relationshipTypes[edge.type] = (relationshipTypes[edge.type] || 0) + 1;
    });

    const metadata: GraphMetadata = {
      totalNodes: transformedNodes.length,
      totalEdges: transformedEdges.length,
      nodeTypes,
      relationshipTypes,
    };

    console.log(`📊 Graph data retrieved: ${transformedNodes.length} nodes, ${transformedEdges.length} edges`);

    return NextResponse.json({
      success: true,
      nodes: transformedNodes,
      edges: transformedEdges,
      metadata,
    });

  } catch (error: any) {
    console.error(`❌ GET /api/projects/${projectId}/graph error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch graph data',
      },
      { status: 500 }
    );
  }
}

// Made with Bob