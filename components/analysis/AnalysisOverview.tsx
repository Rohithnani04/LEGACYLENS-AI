'use client';

/**
 * AnalysisOverview Component
 *
 * Main container for the analysis overview page.
 * Displays project metrics, file breakdown, and analysis status.
 */

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useProjectDetails } from '@/lib/hooks/useAnalysis';
import { useProjectContext } from '@/lib/context/ProjectContext';
import AnalysisMetrics from './AnalysisMetrics';
import FileList from './FileList';
import ProjectDocumentationModal from './ProjectDocumentationModal';
import {
  Button,
  InlineLoading,
  Tag,
  Tile,
  TextInput,
  InlineNotification,
} from '@carbon/react';
import {
  Renew,
  CheckmarkFilled,
  WarningFilled,
  InProgress,
  Time,
  ChartNetwork,
  Idea,
  DocumentBlank,
  Edit,
  Checkmark,
  Close,
} from '@carbon/icons-react';
import Link from 'next/link';

// Constants for styling
const RENAME_INPUT_WIDTH = '400px';
const ACTION_BUTTON_MIN_WIDTH = '200px';

export default function AnalysisOverview() {
  const params = useParams();
  const projectId = params?.id as string;

  const { details, isLoading, isError: detailsError, mutate } = useProjectDetails(projectId);
  const { setCurrentProject } = useProjectContext();
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Set current project in context for chat bubble
  useEffect(() => {
    if (details?.project) {
      setCurrentProject(details.project);
    }
    return () => {
      setCurrentProject(null);
    };
  }, [details?.project, setCurrentProject]);

  // Auto-focus the input when entering edit mode
  useEffect(() => {
    if (isEditingName && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [isEditingName]);

  // Get status icon and color
  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'completed':
        return {
          icon: <CheckmarkFilled size={20} className="text-green-600" />,
          color: 'green' as const,
          text: 'Completed',
        };
      case 'analyzing':
        return {
          icon: <InProgress size={20} className="text-blue-600" />,
          color: 'blue' as const,
          text: 'Analyzing',
        };
      case 'failed':
        return {
          icon: <WarningFilled size={20} className="text-red-600" />,
          color: 'red' as const,
          text: 'Failed',
        };
      case 'uploaded':
        return {
          icon: <Time size={20} className="text-purple-600" />,
          color: 'purple' as const,
          text: 'Ready to Analyze',
        };
      default:
        return {
          icon: <Time size={20} className="text-gray-600" />,
          color: 'gray' as const,
          text: 'Pending',
        };
    }
  };

  // Format date - SQLite returns UTC timestamps without 'Z', so we need to append it
  const formatDate = (dateString: string) => {
    // SQLite datetime('now') returns format like "2026-05-18 19:32:00"
    // We need to tell JavaScript this is UTC by appending 'Z'
    const utcDateString = dateString.includes('Z') ? dateString : `${dateString}Z`;
    return new Date(utcDateString).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Calculate analysis duration
  const getAnalysisDuration = () => {
    if (!details?.analysis?.started_at) return null;
    // SQLite datetime('now') returns format like "2026-05-18 19:32:00"
    // We need to tell JavaScript this is UTC by appending 'Z'
    const startUtc = details.analysis.started_at.includes('Z')
      ? details.analysis.started_at
      : `${details.analysis.started_at}Z`;
    const start = new Date(startUtc);
    
    const end = details.analysis.completed_at
      ? new Date(details.analysis.completed_at.includes('Z')
          ? details.analysis.completed_at
          : `${details.analysis.completed_at}Z`)
      : new Date();
    
    const durationMs = end.getTime() - start.getTime();
    const minutes = Math.floor(durationMs / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  if (detailsError) {
    return (
      <div className="p-8">
        <Tile className="p-6 text-center">
          <WarningFilled size={32} className="text-red-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Failed to Load Project</h3>
          <p className="text-gray-600 mb-4">
            Unable to load project details. Please try again.
          </p>
          <Button kind="primary" as={Link} href="/projects">
            Back to Projects
          </Button>
        </Tile>
      </div>
    );
  }

  const statusDisplay = details ? getStatusDisplay(details.project.status) : null;

  // Handle rename
  const handleStartEdit = () => {
    setEditedName(details?.project.name || '');
    setIsEditingName(true);
    setRenameError(null);
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setEditedName('');
    setRenameError(null);
  };

  const handleSaveEdit = async () => {
    if (!editedName.trim()) {
      setRenameError('Project name cannot be empty');
      return;
    }

    setIsRenaming(true);
    setRenameError(null);

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: editedName.trim() }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to rename project');
      }

      // Refresh project details and clear state
      await mutate();
      setIsEditingName(false);
      setEditedName('');
      setRenameError(null);
    } catch (error: any) {
      console.error('Failed to rename project:', error);
      setRenameError(error.message || 'Failed to rename project');
    } finally {
      setIsRenaming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Header Section */}
      <Tile className="p-6 bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            {/* Project Name with Edit */}
            <div className="flex items-center gap-2 mb-4">
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <TextInput
                    ref={editInputRef}
                    id="project-name-edit"
                    labelText=""
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    disabled={isRenaming}
                    style={{ width: RENAME_INPUT_WIDTH, fontSize: '1.5rem', fontWeight: 'bold' }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSaveEdit();
                      } else if (e.key === 'Escape') {
                        handleCancelEdit();
                      }
                    }}
                  />
                  <Button
                    kind="primary"
                    size="sm"
                    renderIcon={Checkmark}
                    iconDescription="Save"
                    hasIconOnly
                    onClick={handleSaveEdit}
                    disabled={isRenaming}
                  />
                  <Button
                    kind="ghost"
                    size="sm"
                    renderIcon={Close}
                    iconDescription="Cancel"
                    hasIconOnly
                    onClick={handleCancelEdit}
                    disabled={isRenaming}
                  />
                </div>
              ) : (
                <>
                  <h1 className="text-3xl font-bold text-gray-900">
                    {details?.project.name || 'Loading...'}
                  </h1>
                  {details?.project.name && (
                    <Button
                      kind="ghost"
                      size="sm"
                      renderIcon={Edit}
                      iconDescription="Rename project"
                      hasIconOnly
                      onClick={handleStartEdit}
                    />
                  )}
                </>
              )}
            </div>
            
            {/* Rename Error */}
            {renameError && (
              <InlineNotification
                kind="error"
                title="Rename failed"
                subtitle={renameError}
                onClose={() => setRenameError(null)}
                lowContrast
                hideCloseButton={false}
                style={{ marginBottom: '0.75rem', maxWidth: '600px' }}
              />
            )}
            
            {details?.project.description && (
              <p className="text-gray-700 mb-5">{details.project.description}</p>
            )}
            
            <div className="flex items-center gap-4 flex-wrap mb-8">
              {statusDisplay && (
                <div className="flex items-center gap-2">
                  {statusDisplay.icon}
                  <Tag type={statusDisplay.color} size="md">
                    {statusDisplay.text}
                  </Tag>
                </div>
              )}
              {details?.project.created_at && (
                <span className="text-sm text-gray-600 flex items-center gap-2">
                  <Time size={16} />
                  Created {formatDate(details.project.created_at)}
                </span>
              )}
            </div>
            
            {/* Analysis Timeline - Integrated */}
            {details?.analysis && (
              <div className="bg-white/50 backdrop-blur-sm rounded-lg p-5 border border-gray-200" style={{ marginTop: '20px' }}>
                <div className="flex items-center gap-2 mb-4">
                  <Time size={20} className="text-blue-600" />
                  <h3 className="text-base font-semibold text-gray-700 uppercase tracking-wide">Analysis Timeline</h3>
                </div>
                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Started</p>
                    <p className="text-base font-semibold text-gray-900">
                      {formatDate(details.analysis.started_at)}
                    </p>
                  </div>
                  {details.analysis.completed_at && (
                    <>
                      <div>
                        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Completed</p>
                        <p className="text-base font-semibold text-gray-900">
                          {formatDate(details.analysis.completed_at)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Duration</p>
                        <p className="text-base font-semibold text-green-600">{getAnalysisDuration()}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          
          {/* Action Buttons - Stacked vertically with consistent sizing */}
          <div className="flex flex-col gap-2 min-w-[200px]">
            {details?.project.status === 'completed' && (
              <>
                <Button
                  kind="primary"
                  renderIcon={DocumentBlank}
                  onClick={() => setIsDocModalOpen(true)}
                  size="md"
                  style={{ minWidth: ACTION_BUTTON_MIN_WIDTH }}
                >
                  Documentation
                </Button>
                <Button
                  kind="secondary"
                  renderIcon={Idea}
                  as={Link}
                  href={`/projects/${projectId}/recommendations`}
                  size="md"
                  style={{ minWidth: ACTION_BUTTON_MIN_WIDTH }}
                >
                  Recommendations
                </Button>
                <Button
                  kind="tertiary"
                  renderIcon={ChartNetwork}
                  as={Link}
                  href={`/projects/${projectId}/graph`}
                  size="md"
                  style={{ minWidth: ACTION_BUTTON_MIN_WIDTH }}
                >
                  Dependency Graph
                </Button>
                <Button
                  kind="ghost"
                  renderIcon={Renew}
                  as={Link}
                  href={`/projects/${projectId}/analyze`}
                  title="Re-run analysis to regenerate recommendations with latest ICA rules"
                  size="md"
                  style={{ minWidth: ACTION_BUTTON_MIN_WIDTH }}
                >
                  Re-run Analysis
                </Button>
              </>
            )}
            {(details?.project.status === 'uploaded' || details?.project.status === 'failed') && (
              <>
                {details?.files && details.files.length > 0 ? (
                  <Button
                    kind="primary"
                    renderIcon={Renew}
                    as={Link}
                    href={`/projects/${projectId}/analyze`}
                    size="md"
                    style={{ minWidth: ACTION_BUTTON_MIN_WIDTH }}
                  >
                    {details?.project.status === 'failed' ? 'Retry Analysis' : 'Start Analysis'}
                  </Button>
                ) : (
                  <Button
                    kind="primary"
                    renderIcon={Renew}
                    disabled
                    title="Please upload files before starting analysis"
                    size="md"
                    style={{ minWidth: ACTION_BUTTON_MIN_WIDTH }}
                  >
                    Start Analysis
                  </Button>
                )}
              </>
            )}
            {details?.project.status === 'analyzing' && (
              <div className="flex justify-end w-full">
                <InlineLoading description="Analyzing..." style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }} />
              </div>
            )}
          </div>
        </div>
      </Tile>

      {/* Metrics */}
      <AnalysisMetrics
        details={details}
        isLoading={isLoading}
      />

      {/* File List */}
      {details?.files && details.files.length > 0 && (
        <FileList
          files={details.files}
          isLoading={isLoading}
          projectId={projectId}
        />
      )}

      {/* Empty State */}
      {!isLoading && details?.files && details.files.length === 0 && (
        <Tile className="p-6 text-center">
          <p className="text-gray-600 mb-4">
            No files uploaded yet. Upload a ZIP file to get started.
          </p>
          <Button kind="primary" as={Link} href={`/upload?project=${projectId}`}>
            Upload Files
          </Button>
        </Tile>
      )}

      {/* Project Documentation Modal */}
      {details?.project && (
        <ProjectDocumentationModal
          isOpen={isDocModalOpen}
          onClose={() => setIsDocModalOpen(false)}
          projectId={projectId}
          projectName={details.project.name}
        />
      )}
    </div>
  );
}

// Made with Bob