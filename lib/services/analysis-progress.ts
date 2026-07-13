/**
 * Analysis Progress Tracker
 * In-memory store for tracking analysis progress
 */

interface AnalysisProgress {
  projectId: string;
  totalFiles: number;
  analyzedFiles: number;
  currentFile: string;
  status: 'initializing' | 'analyzing' | 'complete' | 'error';
  error?: string;
  startedAt: Date;
  updatedAt: Date;
}

// In-memory store (will be lost on server restart, but that's OK for progress tracking)
const progressStore = new Map<string, AnalysisProgress>();

export const analysisProgress = {
  /**
   * Initialize progress tracking for a project
   */
  init(projectId: string, totalFiles: number): void {
    progressStore.set(projectId, {
      projectId,
      totalFiles,
      analyzedFiles: 0,
      currentFile: '',
      status: 'initializing',
      startedAt: new Date(),
      updatedAt: new Date(),
    });
  },

  /**
   * Update progress for a file
   */
  update(projectId: string, analyzedFiles: number, currentFile: string): void {
    const progress = progressStore.get(projectId);
    if (progress) {
      progress.analyzedFiles = analyzedFiles;
      progress.currentFile = currentFile;
      progress.status = 'analyzing';
      progress.updatedAt = new Date();
      progressStore.set(projectId, progress);
    }
  },

  /**
   * Mark analysis as complete
   */
  complete(projectId: string): void {
    const progress = progressStore.get(projectId);
    if (progress) {
      progress.status = 'complete';
      progress.updatedAt = new Date();
      progressStore.set(projectId, progress);
      
      // Clean up after 5 minutes
      setTimeout(() => {
        progressStore.delete(projectId);
      }, 5 * 60 * 1000);
    }
  },

  /**
   * Mark analysis as failed
   */
  error(projectId: string, error: string): void {
    const progress = progressStore.get(projectId);
    if (progress) {
      progress.status = 'error';
      progress.error = error;
      progress.updatedAt = new Date();
      progressStore.set(projectId, progress);
      
      // Clean up after 5 minutes
      setTimeout(() => {
        progressStore.delete(projectId);
      }, 5 * 60 * 1000);
    }
  },

  /**
   * Get current progress
   */
  get(projectId: string): AnalysisProgress | null {
    return progressStore.get(projectId) || null;
  },

  /**
   * Clear progress (for cleanup)
   */
  clear(projectId: string): void {
    progressStore.delete(projectId);
  },
};

// Made with Bob