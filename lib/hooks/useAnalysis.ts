'use client';

/**
 * useAnalysis Hook
 * 
 * Custom hook for fetching analysis data using SWR.
 * Provides access to project details, technical debt, recommendations, and graph data.
 */

import useSWR from 'swr';

/**
 * Project Details Interface
 */
export interface ProjectDetails {
  project: {
    id: string;
    name: string;
    description?: string;
    status: 'created' | 'uploading' | 'uploaded' | 'analyzing' | 'completed' | 'failed';
    created_at: string;
    updated_at: string;
    file_count?: number;
    analysis_id?: string;
  };
  files: Array<{
    id: string;
    project_id: string;
    file_path: string;
    file_type: string;
    file_size: number;
    lines_of_code?: number;
    complexity_score?: number;
    uploaded_at: string;
  }>;
  analysis?: {
    id: string;
    project_id: string;
    status: string;
    started_at: string;
    completed_at?: string;
    total_files: number;
    total_loc: number;
    ica_rules_applied: string[];
  };
}

/**
 * Recommendations Interface
 */
export interface Recommendations {
  strategy: 'Refactoring' | 'Replatforming' | 'Rebuilding';
  components: Array<{
    name: string;
    current_tech: string;
    recommended_tech: string;
    effort: 'low' | 'medium' | 'high';
    priority: number;
    rationale: string;
    ica_rules: string[];
  }>;
  roadmap: Array<{
    phase: number;
    name: string;
    duration: string;
    components: string[];
    dependencies: string[];
  }>;
  target_architecture: {
    frontend: string[];
    backend: string[];
    database: string[];
    infrastructure: string[];
  };
  ica_rules_applied: string[];
}

/**
 * Graph Data Interface
 */
export interface GraphData {
  nodes: Array<{
    id: string;
    label: string;
    type: 'Program' | 'Copybook' | 'JCL' | 'DataFile';
    properties: Record<string, any>;
  }>;
  edges: Array<{
    source: string;
    target: string;
    type: 'CALLS' | 'INCLUDES' | 'EXECUTES' | 'READS' | 'WRITES';
  }>;
  metadata: {
    node_count: number;
    edge_count: number;
    node_types: Record<string, number>;
    edge_types: Record<string, number>;
  };
}

/**
 * Fetcher function for SWR
 */
const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to fetch');
  }
  return res.json();
};

/**
 * Hook for fetching project details with files and analysis
 */
export function useProjectDetails(projectId: string | null) {
  const { data, error, isLoading, mutate } = useSWR<ProjectDetails>(
    projectId ? `/api/projects/${projectId}` : null,
    fetcher,
    {
      refreshInterval: 3000, // Refresh every 3 seconds for status updates
      revalidateOnFocus: true,
    }
  );

  return {
    details: data || null,
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Hook for fetching modernization recommendations
 */
export function useRecommendations(projectId: string | null) {
  const { data, error, isLoading, mutate } = useSWR<Recommendations>(
    projectId ? `/api/projects/${projectId}/recommendations` : null,
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  return {
    recommendations: data || null,
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Hook for fetching graph data
 */
export function useGraphData(projectId: string | null) {
  const { data, error, isLoading, mutate } = useSWR<GraphData>(
    projectId ? `/api/projects/${projectId}/graph` : null,
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  return {
    graph: data || null,
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Combined hook for all analysis data
 */
export function useAnalysis(projectId: string | null) {
  const details = useProjectDetails(projectId);
  const recommendations = useRecommendations(projectId);
  const graph = useGraphData(projectId);

  return {
    details: details.details,
    recommendations: recommendations.recommendations,
    graph: graph.graph,
    isLoading: details.isLoading || recommendations.isLoading || graph.isLoading,
    isError: details.isError || recommendations.isError || graph.isError,
    mutate: () => {
      details.mutate();
      recommendations.mutate();
      graph.mutate();
    },
  };
}

// Made with Bob