/**
 * Custom hook for fetching and managing graph data
 */

import useSWR from 'swr';
import { GraphData } from '../utils/graph-utils';

const fetcher = (url: string) => fetch(url).then(res => res.json());

/**
 * Hook to fetch graph data for a project
 */
export function useGraph(projectId: string | undefined) {
  const { data, error, isLoading, mutate } = useSWR<GraphData>(
    projectId ? `/api/projects/${projectId}/graph` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 60000, // Cache for 1 minute
    }
  );

  return {
    graph: data,
    isLoading,
    isError: error,
    mutate,
  };
}

// Made with Bob
