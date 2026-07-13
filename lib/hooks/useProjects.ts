'use client';

/**
 * useProjects Hook
 * 
 * Custom hook for fetching and managing projects data using SWR.
 * Provides real-time data synchronization and automatic revalidation.
 */

import useSWR from 'swr';
import { useState, useCallback } from 'react';

/**
 * Project interface
 */
export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'created' | 'uploading' | 'uploaded' | 'analyzing' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
  file_count?: number;
  analysis_id?: string;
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
 * Hook for fetching all projects
 */
export function useProjects(searchQuery?: string) {
  const url = searchQuery 
    ? `/api/projects?q=${encodeURIComponent(searchQuery)}`
    : '/api/projects';
  
  const { data, error, isLoading, mutate } = useSWR<{ projects: Project[] }>(
    url,
    fetcher,
    {
      refreshInterval: 5000, // Refresh every 5 seconds for status updates
      revalidateOnFocus: true,
    }
  );

  return {
    projects: data?.projects || [],
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Hook for fetching a single project
 */
export function useProject(projectId: string | null) {
  const { data, error, isLoading, mutate } = useSWR<{ project: Project }>(
    projectId ? `/api/projects/${projectId}` : null,
    fetcher,
    {
      refreshInterval: 3000, // Refresh every 3 seconds for status updates
      revalidateOnFocus: true,
    }
  );

  return {
    project: data?.project || null,
    isLoading,
    isError: error,
    mutate,
  };
}

/**
 * Hook for project operations (create, delete)
 */
export function useProjectOperations() {
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create a new project
   */
  const createProject = useCallback(async (name: string, description?: string) => {
    setIsCreating(true);
    setError(null);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to create project');
      }

      const data = await res.json();
      return data.project;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create project';
      setError(errorMessage);
      throw err;
    } finally {
      setIsCreating(false);
    }
  }, []);

  /**
   * Delete a project
   */
  const deleteProject = useCallback(async (projectId: string) => {
    setIsDeleting(true);
    setError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to delete project');
      }

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete project';
      setError(errorMessage);
      throw err;
    } finally {
      setIsDeleting(false);
    }
  }, []);

  /**
   * Upload file to project
   */
  const uploadFile = useCallback(async (projectId: string, file: File, onProgress?: (progress: number) => void) => {
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();

      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable && onProgress) {
            const progress = (e.loaded / e.total) * 100;
            onProgress(progress);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            const error = JSON.parse(xhr.responseText);
            reject(new Error(error.error || 'Upload failed'));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Upload failed'));
        });

        xhr.open('POST', `/api/projects/${projectId}/upload`);
        xhr.send(formData);
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Upload failed';
      setError(errorMessage);
      throw err;
    }
  }, []);

  return {
    createProject,
    deleteProject,
    uploadFile,
    isCreating,
    isDeleting,
    error,
  };
}

// Made with Bob