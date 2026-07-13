/**
 * Project Service Layer
 * 
 * Business logic for project management operations.
 * Handles CRUD operations, file management, and status tracking.
 */

import { v4 as uuidv4 } from 'uuid';
import { projectDb, fileDb, analysisDb } from '@/lib/db/sqlite';
import { clearProjectGraph } from '@/lib/db/sqlite-graph';
import { cleanupProjectFiles } from './file-processor';
import {
  Project,
  ProjectFile,
  ProjectStatus,
  CreateProjectRequest,
  FileType,
} from '@/lib/types/project';

/**
 * Create a new project
 */
export async function createProject(
  request: CreateProjectRequest
): Promise<Project> {
  const projectId = uuidv4();
  
  projectDb.create(projectId, request.name, request.description);
  
  const project = projectDb.getById(projectId);
  
  if (!project) {
    throw new Error('Failed to create project');
  }
  
  console.log(`✅ Created project: ${projectId} - ${request.name}`);
  
  return project as Project;
}

/**
 * Get project by ID
 */
export async function getProject(projectId: string): Promise<Project | null> {
  const project = projectDb.getById(projectId);
  return project as Project | null;
}

/**
 * Get all projects
 */
export async function getAllProjects(): Promise<Project[]> {
  const projects = projectDb.getAll();
  return projects as Project[];
}

/**
 * Update project status
 */
export async function updateProjectStatus(
  projectId: string,
  status: ProjectStatus
): Promise<void> {
  projectDb.updateStatus(projectId, status);
  console.log(`📊 Updated project ${projectId} status to: ${status}`);
}

/**
 * Update project name
 */
export async function updateProjectName(
  projectId: string,
  name: string
): Promise<void> {
  projectDb.updateName(projectId, name);
  console.log(`✏️ Updated project ${projectId} name to: ${name}`);
}

/**
 * Delete project and all associated data
 */
export async function deleteProject(projectId: string): Promise<void> {
  const uploadDir = process.env.UPLOAD_DIR || '../database/uploads';
  
  // Delete from SQLite (cascades to files and analysis)
  projectDb.delete(projectId);
  
  // Delete graph data from SQLite
  clearProjectGraph(projectId);
  
  // Delete uploaded files
  await cleanupProjectFiles(projectId, uploadDir);
  
  console.log(`🗑️ Deleted project: ${projectId}`);
}

/**
 * Get project files
 */
export async function getProjectFiles(projectId: string): Promise<ProjectFile[]> {
  const files = fileDb.getByProjectId(projectId);
  return files as ProjectFile[];
}

/**
 * Add files to project
 */
export async function addProjectFiles(
  projectId: string,
  files: Array<{
    filename: string;
    type: FileType;
    path: string;
    size: number;
    loc?: number;
    code_lines?: number;
    blank_lines?: number;
    comment_lines?: number;
    complexity?: number;
    complexity_level?: string;
  }>
): Promise<void> {
  for (const file of files) {
    const fileId = uuidv4();
    fileDb.create({
      id: fileId,
      project_id: projectId,
      filename: file.filename,
      file_type: file.type,
      file_path: file.path,
      file_size: file.size,
      lines_of_code: file.loc,
      code_lines: file.code_lines,
      blank_lines: file.blank_lines,
      comment_lines: file.comment_lines,
      complexity_score: file.complexity,
      complexity_level: file.complexity_level,
    });
  }
  
  console.log(`📁 Added ${files.length} files to project: ${projectId}`);
}

/**
 * Get project analysis
 */
export async function getProjectAnalysis(projectId: string) {
  const analysis = analysisDb.getByProjectId(projectId);
  return analysis;
}

/**
 * Create analysis record
 */
export async function createAnalysis(projectId: string): Promise<string> {
  const analysisId = analysisDb.create(projectId);
  console.log(`📊 Created analysis: ${analysisId} for project: ${projectId}`);
  return analysisId;
}

/**
 * Update analysis results
 */
export async function updateAnalysis(
  analysisId: string,
  data: {
    status?: string;
    ica_analysis_id?: string;
    summary?: any;
    programs?: any;
    dependencies?: any;
    technical_debt?: any;
    recommendations?: any;
    implementation_guide?: any;
    project_documentation?: string;
    ica_rules_applied?: any;
    error_message?: string;
    completed_at?: string;
  }
): Promise<void> {
  analysisDb.update(analysisId, data);
  console.log(`📊 Updated analysis: ${analysisId}`);
}

/**
 * Get project statistics
 */
export async function getProjectStats(projectId: string): Promise<{
  fileCount: number;
  totalSize: number;
  filesByType: Record<FileType, number>;
  hasAnalysis: boolean;
  analysisStatus?: string;
}> {
  const files = await getProjectFiles(projectId);
  const analysis = await getProjectAnalysis(projectId);
  
  const filesByType: Record<FileType, number> = {
    COBOL: 0,
    JCL: 0,
    SAS: 0,
    COPYBOOK: 0,
    DATA: 0,
    PROC: 0,
    DOCUMENT: 0,
    UNKNOWN: 0,
  };
  
  let totalSize = 0;
  
  for (const file of files) {
    filesByType[file.file_type]++;
    totalSize += file.size_bytes;
  }
  
  return {
    fileCount: files.length,
    totalSize,
    filesByType,
    hasAnalysis: !!analysis,
    analysisStatus: analysis?.status,
  };
}

/**
 * Validate project exists
 */
export async function validateProjectExists(projectId: string): Promise<boolean> {
  const project = await getProject(projectId);
  return !!project;
}

/**
 * Get project with full details
 */
export async function getProjectDetails(projectId: string): Promise<{
  project: Project | null;
  files: ProjectFile[];
  analysis: any;
  stats: any;
}> {
  const project = await getProject(projectId);
  const files = await getProjectFiles(projectId);
  const analysis = await getProjectAnalysis(projectId);
  const stats = await getProjectStats(projectId);
  
  return {
    project,
    files,
    analysis,
    stats,
  };
}

/**
 * Search projects by name
 */
export async function searchProjects(query: string): Promise<Project[]> {
  const allProjects = await getAllProjects();
  
  if (!query) {
    return allProjects;
  }
  
  const lowerQuery = query.toLowerCase();
  return allProjects.filter(project => 
    project.name.toLowerCase().includes(lowerQuery) ||
    project.description?.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Get projects by status
 */
export async function getProjectsByStatus(status: ProjectStatus): Promise<Project[]> {
  const allProjects = await getAllProjects();
  return allProjects.filter(project => project.status === status);
}

/**
 * Get recent projects
 */
export async function getRecentProjects(limit: number = 10): Promise<Project[]> {
  const allProjects = await getAllProjects();
  return allProjects.slice(0, limit);
}

// Made with Bob
