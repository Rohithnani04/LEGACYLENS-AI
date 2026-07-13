/**
 * Project-related TypeScript types
 */

export type ProjectStatus = 'created' | 'uploading' | 'uploaded' | 'analyzing' | 'completed' | 'failed';

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  filename: string;
  file_type: FileType;
  file_path: string;
  size_bytes: number;
  created_at: string;
}

export type FileType =
  | 'COBOL'
  | 'JCL'
  | 'SAS'
  | 'COPYBOOK'
  | 'DATA'
  | 'PROC'
  | 'DOCUMENT'
  | 'UNKNOWN';

export interface FileUploadRequest {
  projectId: string;
  file: File;
}

export interface FileUploadResponse {
  success: boolean;
  fileCount: number;
  files: Array<{
    filename: string;
    type: FileType;
    size: number;
  }>;
  error?: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
}

export interface CreateProjectResponse {
  success: boolean;
  project?: Project;
  error?: string;
}

export interface ProjectListResponse {
  success: boolean;
  projects: Project[];
  error?: string;
}

export interface ProjectDetailsResponse {
  success: boolean;
  project?: Project;
  files?: ProjectFile[];
  analysis?: AnalysisResult;
  error?: string;
}

export interface AnalysisResult {
  id: string;
  project_id: string;
  ica_analysis_id?: string;
  status: AnalysisStatus;
  summary?: AnalysisSummary;
  programs?: ProgramInfo[];
  dependencies?: DependencyInfo[];
  technical_debt?: TechnicalDebtSummary;
  recommendations?: RecommendationInfo;
  ica_rules_applied?: string[];
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface AnalysisSummary {
  total_programs: number;
  total_jcl_jobs: number;
  total_copybooks: number;
  total_loc: number;
  languages: Record<string, number>;
  complexity_distribution: {
    low: number;
    medium: number;
    high: number;
  };
}

export interface ProgramInfo {
  id: string;
  name: string;
  type: string;
  language: string;
  loc: number;
  complexity: number;
  dependencies: string[];
  technical_debt_score: number;
  issues: string[];
}

export interface DependencyInfo {
  from: string;
  to: string;
  type: 'CALLS' | 'INCLUDES' | 'EXECUTES' | 'READS' | 'WRITES';
  strength: number;
}

export interface TechnicalDebtSummary {
  total_score: number;
  categories: {
    code_quality: number;
    maintainability: number;
    security: number;
    performance: number;
  };
  top_issues: Array<{
    severity: 'critical' | 'high' | 'medium' | 'low';
    category: string;
    description: string;
    affected_files: string[];
  }>;
}

export interface RecommendationInfo {
  strategy: 'rehost' | 'replatform' | 'refactor' | 'rebuild' | 'replace';
  confidence: number;
  ica_rules_applied: string[];
  components: Array<{
    name: string;
    current_tech: string;
    recommended_tech: string;
    effort: 'low' | 'medium' | 'high';
    priority: number;
    rationale: string;
  }>;
  estimated_effort: {
    hours: number;
    complexity: 'low' | 'medium' | 'high';
  };
  risks: Array<{
    description: string;
    severity: 'low' | 'medium' | 'high';
    mitigation: string;
  }>;
}

// Made with Bob
