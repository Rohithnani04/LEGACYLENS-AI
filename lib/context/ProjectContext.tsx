'use client';

/**
 * Project Context Provider
 * 
 * Provides global project state management across the application.
 * Used to share current project data between components without prop drilling.
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

/**
 * Project data structure
 */
export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'created' | 'uploading' | 'uploaded' | 'analyzing' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
}

/**
 * Analysis data structure
 */
export interface Analysis {
  id: string;
  project_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  summary?: any;
  programs?: any[];
  dependencies?: any[];
  technical_debt?: any;
  recommendations?: any;
  ica_rules_applied?: string[];
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

/**
 * Project context value
 */
interface ProjectContextValue {
  currentProject: Project | null;
  currentAnalysis: Analysis | null;
  setCurrentProject: (project: Project | null) => void;
  setCurrentAnalysis: (analysis: Analysis | null) => void;
  refreshProject: () => Promise<void>;
  refreshAnalysis: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

/**
 * Create context with default values
 */
const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

/**
 * Project Context Provider Props
 */
interface ProjectProviderProps {
  children: ReactNode;
}

/**
 * Project Context Provider Component
 */
export function ProjectProvider({ children }: ProjectProviderProps) {
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<Analysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Refresh current project data from API
   */
  const refreshProject = useCallback(async () => {
    if (!currentProject?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${currentProject.id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch project');
      }

      const data = await response.json();
      if (data.success && data.project) {
        setCurrentProject(data.project);
      }
    } catch (err: any) {
      console.error('Failed to refresh project:', err);
      setError(err.message || 'Failed to refresh project');
    } finally {
      setIsLoading(false);
    }
  }, [currentProject?.id]);

  /**
   * Refresh current analysis data from API
   */
  const refreshAnalysis = useCallback(async () => {
    if (!currentProject?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${currentProject.id}/analyze`);
      if (!response.ok) {
        throw new Error('Failed to fetch analysis');
      }

      const data = await response.json();
      if (data.success && data.analysis) {
        setCurrentAnalysis(data.analysis);
      }
    } catch (err: any) {
      console.error('Failed to refresh analysis:', err);
      setError(err.message || 'Failed to refresh analysis');
    } finally {
      setIsLoading(false);
    }
  }, [currentProject?.id]);

  const value: ProjectContextValue = {
    currentProject,
    currentAnalysis,
    setCurrentProject,
    setCurrentAnalysis,
    refreshProject,
    refreshAnalysis,
    isLoading,
    error,
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
}

/**
 * Hook to use Project Context
 * 
 * @throws Error if used outside ProjectProvider
 */
export function useProjectContext(): ProjectContextValue {
  const context = useContext(ProjectContext);
  
  if (context === undefined) {
    throw new Error('useProjectContext must be used within a ProjectProvider');
  }
  
  return context;
}

/**
 * Hook to get current project (convenience wrapper)
 */
export function useCurrentProject(): Project | null {
  const { currentProject } = useProjectContext();
  return currentProject;
}

/**
 * Hook to get current analysis (convenience wrapper)
 */
export function useCurrentAnalysis(): Analysis | null {
  const { currentAnalysis } = useProjectContext();
  return currentAnalysis;
}

// Made with Bob