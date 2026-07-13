'use client';

/**
 * ProjectCard Component
 * 
 * Displays a project as a card with status, metadata, and actions.
 * Used in grid view of projects list.
 */

import Link from 'next/link';
import { Tile, Tag, Button } from '@carbon/react';
import { TrashCan, View } from '@carbon/icons-react';
import { formatDistanceToNow } from 'date-fns';
import type { Project } from '@/lib/hooks/useProjects';

/**
 * ProjectCard Props
 */
interface ProjectCardProps {
  project: Project;
  onDelete?: (projectId: string) => void;
}

/**
 * Get status tag color
 */
function getStatusColor(status: Project['status']): 'blue' | 'green' | 'red' | 'gray' | 'purple' {
  switch (status) {
    case 'completed':
      return 'green';
    case 'analyzing':
    case 'uploading':
      return 'blue';
    case 'failed':
      return 'red';
    case 'uploaded':
      return 'purple';
    default:
      return 'gray';
  }
}

/**
 * Format status text
 */
function formatStatus(status: Project['status']): string {
  switch (status) {
    case 'created':
      return 'Created';
    case 'uploading':
      return 'Uploading';
    case 'uploaded':
      return 'Uploaded';
    case 'analyzing':
      return 'Analyzing';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

/**
 * ProjectCard Component
 */
export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete(project.id);
    }
  };

  // Determine actual status based on file count
  const actualStatus = project.status === 'uploaded' && (!project.file_count || project.file_count === 0)
    ? 'created'
    : project.status;

  return (
    <Tile className="h-full flex flex-col p-6 hover:shadow-lg transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-900 truncate mb-1">
              {project.name}
            </h3>
            {project.description && (
              <p className="text-sm text-gray-600 line-clamp-2">
                {project.description}
              </p>
            )}
          </div>
          <Tag type={getStatusColor(actualStatus)} size="sm" className="ml-2 flex-shrink-0">
            {formatStatus(actualStatus)}
          </Tag>
        </div>

        <div className="flex-1 mb-4">
          <div className="text-sm text-gray-500 space-y-1">
            <div>
              Created {formatDistanceToNow(new Date(project.created_at.includes('Z') ? project.created_at : `${project.created_at}Z`), { addSuffix: true })}
            </div>
            {project.file_count !== undefined && (
              <div>
                {project.file_count} {project.file_count === 1 ? 'file' : 'files'}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2 pt-4 border-t border-gray-200">
          <Button
            kind="ghost"
            size="sm"
            renderIcon={View}
            className="flex-1"
            as={Link}
            href={`/projects/${project.id}/overview`}
          >
            View Details
          </Button>
          {onDelete && (
            <Button
              kind="danger--ghost"
              size="sm"
              renderIcon={TrashCan}
              hasIconOnly
              iconDescription="Delete project"
              onClick={handleDelete}
            />
          )}
        </div>
    </Tile>
  );
}

// Made with Bob