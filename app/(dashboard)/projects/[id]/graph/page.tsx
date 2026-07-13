'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loading, Button } from '@carbon/react';
import { ArrowLeft } from '@carbon/icons-react';
import { useProjectContext } from '@/lib/context/ProjectContext';
import { useGraph } from '@/lib/hooks/useGraph';
import { transformGraphData, GraphNode, GraphEdge, D3Node } from '@/lib/utils/graph-utils';
import DependencyGraph, { useGraphZoom } from '@/components/graph/DependencyGraph';
import GraphControls from '@/components/graph/GraphControls';
import GraphLegend from '@/components/graph/GraphLegend';
import NodeDetails from '@/components/graph/NodeDetails';
import styles from '@/styles/graph.module.css';

export default function GraphPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { graph, isLoading, isError } = useGraph(projectId);
  const { setCurrentProject } = useProjectContext();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { zoomIn, zoomOut, zoomFit, exportSVG } = useGraphZoom(svgRef as React.RefObject<SVGSVGElement>);

  // Filter states
  const [selectedNodeTypes, setSelectedNodeTypes] = useState<GraphNode['type'][]>([
    'Program',
    'Copybook',
    'JCL',
    'DataFile',
  ]);
  const [selectedEdgeTypes, setSelectedEdgeTypes] = useState<GraphEdge['type'][]>([
    'CALLS',
    'INCLUDES',
    'EXECUTES',
    'READS',
    'WRITES',
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState<D3Node | null>(null);

  // Set current project for chat bubble
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}`);
        const data = await response.json();
        if (data.success && data.project) {
          setCurrentProject(data.project);
        }
      } catch (error) {
        console.error('Failed to fetch project:', error);
      }
    };

    fetchProject();

    return () => {
      setCurrentProject(null);
    };
  }, [projectId, setCurrentProject]);

  // Transform graph data
  const graphData = useMemo(() => {
    if (!graph || !graph.nodes || !graph.edges) {
      return { nodes: [], links: [] };
    }
    return transformGraphData(graph);
  }, [graph]);

  // Get unique node and edge types
  const nodeTypes = useMemo(() => {
    const types = new Set<GraphNode['type']>();
    graphData.nodes.forEach(node => types.add(node.type));
    return Array.from(types);
  }, [graphData.nodes]);

  const edgeTypes = useMemo(() => {
    const types = new Set<GraphEdge['type']>();
    graphData.links.forEach(link => types.add(link.type));
    return Array.from(types);
  }, [graphData.links]);

  if (isLoading) {
    return (
      <div className={styles.graphContainer}>
        <div className={styles.loading}>
          <Loading description="Loading dependency graph..." withOverlay={false} />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.graphContainer}>
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>⚠️</div>
          <div className={styles.emptyTitle}>Failed to Load Graph</div>
          <div className={styles.emptyDescription}>
            There was an error loading the dependency graph. Please try again later.
          </div>
        </div>
      </div>
    );
  }

  if (!graph || graphData.nodes.length === 0) {
    return (
      <div className={styles.graphContainer}>
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📊</div>
          <div className={styles.emptyTitle}>No Graph Data Available</div>
          <div className={styles.emptyDescription}>
            The dependency graph has not been generated yet. Please run the analysis first.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '8px' }}>
            Dependency Graph
          </h2>
          <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px' }}>
            Interactive visualization of code dependencies and relationships
          </p>
        </div>
        <Button
          kind="secondary"
          size="md"
          renderIcon={ArrowLeft}
          onClick={() => router.push(`/projects/${projectId}/overview`)}
        >
          Back to Overview
        </Button>
      </div>

      <div className={styles.graphContainer}>
        <DependencyGraph
          nodes={graphData.nodes}
          links={graphData.links}
          selectedNodeTypes={selectedNodeTypes}
          selectedEdgeTypes={selectedEdgeTypes}
          searchQuery={searchQuery}
          onNodeSelect={setSelectedNode}
        />

        <GraphControls
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          selectedNodeTypes={selectedNodeTypes}
          selectedEdgeTypes={selectedEdgeTypes}
          searchQuery={searchQuery}
          onNodeTypeChange={setSelectedNodeTypes}
          onEdgeTypeChange={setSelectedEdgeTypes}
          onSearchChange={setSearchQuery}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onZoomFit={zoomFit}
          onExport={exportSVG}
        />

        <GraphLegend />

        {selectedNode && (
          <NodeDetails
            node={selectedNode}
            links={graphData.links}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>

      {/* Graph Statistics */}
      <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div style={{ padding: '16px', background: 'var(--cds-layer-01)', border: '1px solid var(--cds-border-subtle-01)', borderRadius: '4px' }}>
          <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', marginBottom: '4px' }}>
            Total Nodes
          </div>
          <div style={{ fontSize: '24px', fontWeight: 600 }}>
            {graphData.nodes.length}
          </div>
        </div>

        <div style={{ padding: '16px', background: 'var(--cds-layer-01)', border: '1px solid var(--cds-border-subtle-01)', borderRadius: '4px' }}>
          <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', marginBottom: '4px' }}>
            Total Relationships
          </div>
          <div style={{ fontSize: '24px', fontWeight: 600 }}>
            {graphData.links.length}
          </div>
        </div>

        <div style={{ padding: '16px', background: 'var(--cds-layer-01)', border: '1px solid var(--cds-border-subtle-01)', borderRadius: '4px' }}>
          <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', marginBottom: '4px' }}>
            Programs
          </div>
          <div style={{ fontSize: '24px', fontWeight: 600 }}>
            {graphData.nodes.filter(n => n.type === 'Program').length}
          </div>
        </div>

        <div style={{ padding: '16px', background: 'var(--cds-layer-01)', border: '1px solid var(--cds-border-subtle-01)', borderRadius: '4px' }}>
          <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', marginBottom: '4px' }}>
            Copybooks
          </div>
          <div style={{ fontSize: '24px', fontWeight: 600 }}>
            {graphData.nodes.filter(n => n.type === 'Copybook').length}
          </div>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
