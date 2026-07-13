'use client';

/**
 * ProjectList Component
 * 
 * Displays projects in either grid or table view with search and filtering.
 * Uses IBM Carbon DataTable for table view and ProjectCard for grid view.
 */

import React, { useState, useMemo } from 'react';
import {
  DataTable,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  TableContainer,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
  Button,
  Tag,
  Modal,
  Loading,
} from '@carbon/react';
import { Add, Grid, List, TrashCan } from '@carbon/icons-react';
import { formatDistanceToNow } from 'date-fns';
import { ProjectCard } from './ProjectCard';
import { useProjects, useProjectOperations, type Project } from '@/lib/hooks/useProjects';

/**
 * ProjectList Props
 */
interface ProjectListProps {
  onCreateProject?: () => void;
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
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/**
 * ProjectList Component
 */
export function ProjectList({ onCreateProject }: ProjectListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  const { projects, isLoading, mutate } = useProjects(searchQuery);
  const { deleteProject, isDeleting } = useProjectOperations();

  // Filter projects based on search
  const filteredProjects = useMemo(() => {
    if (!searchQuery) return projects;
    const query = searchQuery.toLowerCase();
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(query) ||
        project.description?.toLowerCase().includes(query)
    );
  }, [projects, searchQuery]);

  // Handle delete confirmation
  const handleDeleteClick = (project: Project) => {
    setProjectToDelete(project);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!projectToDelete) return;

    try {
      await deleteProject(projectToDelete.id);
      mutate(); // Refresh the list
    } catch (error) {
      console.error('Failed to delete project:', error);
    } finally {
      // Always close the modal and reset state
      setDeleteModalOpen(false);
      setProjectToDelete(null);
    }
  };

  // Table headers
  const headers = [
    { key: 'name', header: 'Project Name' },
    { key: 'status', header: 'Status' },
    { key: 'files', header: 'Files' },
    { key: 'created', header: 'Created' },
    { key: 'actions', header: 'Actions' },
  ];

  // Transform projects for DataTable
  const rows = filteredProjects.map((project) => ({
    id: project.id,
    name: project.name,
    status: (
      <Tag type={getStatusColor(project.status)} size="sm">
        {formatStatus(project.status)}
      </Tag>
    ),
    files: project.file_count || 0,
    created: formatDistanceToNow(new Date(project.created_at.includes('Z') ? project.created_at : `${project.created_at}Z`), { addSuffix: true }),
    actions: (
      <Button
        kind="danger--ghost"
        size="sm"
        renderIcon={TrashCan}
        hasIconOnly
        iconDescription="Delete"
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation();
          handleDeleteClick(project);
        }}
      />
    ),
  }));

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading description="Loading projects..." withOverlay={false} />
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Projects</h2>
            <p className="text-sm text-gray-600 mt-1">
              {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              kind="ghost"
              size="sm"
              renderIcon={viewMode === 'grid' ? List : Grid}
              hasIconOnly
              iconDescription={viewMode === 'grid' ? 'Table view' : 'Grid view'}
              onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')}
            />
            {onCreateProject && (
              <Button
                kind="primary"
                size="sm"
                renderIcon={Add}
                onClick={onCreateProject}
              >
                New Project
              </Button>
            )}
          </div>
        </div>

        <div className="mb-4">
          <TableToolbarSearch
            placeholder="Search projects..."
            onChange={(e: any) => setSearchQuery(e.target?.value || e)}
            value={searchQuery}
          />
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">
            {searchQuery ? 'No projects found matching your search.' : 'No projects yet.'}
          </p>
          {!searchQuery && onCreateProject && (
            <Button kind="primary" renderIcon={Add} onClick={onCreateProject}>
              Create Your First Project
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={() => handleDeleteClick(project)}
            />
          ))}
        </div>
      ) : (
        <DataTable rows={rows} headers={headers}>
          {({ rows, headers, getTableProps, getHeaderProps, getRowProps }) => (
            <TableContainer>
              <Table {...getTableProps()}>
                <TableHead>
                  <TableRow>
                    {headers.map((header) => (
                      <TableHeader {...getHeaderProps({ header })} key={header.key}>
                        {header.header}
                      </TableHeader>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      {...getRowProps({ row })}
                      key={row.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => window.location.href = `/projects/${row.id}`}
                    >
                      {row.cells.map((cell) => (
                        <TableCell key={cell.id}>{cell.value}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DataTable>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteModalOpen}
        danger
        modalHeading="Delete Project"
        modalLabel="Confirm Deletion"
        primaryButtonText="Delete"
        secondaryButtonText="Cancel"
        onRequestClose={() => setDeleteModalOpen(false)}
        onRequestSubmit={handleDeleteConfirm}
        primaryButtonDisabled={isDeleting}
      >
        <p>
          Are you sure you want to delete <strong>{projectToDelete?.name}</strong>?
          This action cannot be undone and will delete all associated files and analysis data.
        </p>
      </Modal>
    </>
  );
}

// Made with Bob