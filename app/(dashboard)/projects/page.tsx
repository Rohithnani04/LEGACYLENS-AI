'use client';

/**
 * Projects List Page
 *
 * Main page for viewing and managing all projects.
 * Displays projects in grid or table view with search and filtering.
 */

import { useState } from 'react';
import {
  Modal,
  TextInput,
  TextArea,
  Form,
  FormGroup,
} from '@carbon/react';
import { ProjectList } from '@/components/projects/ProjectList';
import { useProjectOperations } from '@/lib/hooks/useProjects';
import { useRouter } from 'next/navigation';

/**
 * Projects Page Component
 */
export default function ProjectsPage() {
  const router = useRouter();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const { createProject, isCreating, error } = useProjectOperations();

  const handleCreateProject = async () => {
    if (!projectName.trim()) return;

    try {
      const project = await createProject(projectName, projectDescription);
      setCreateModalOpen(false);
      setProjectName('');
      setProjectDescription('');
      // Navigate to upload page for the new project
      router.push(`/upload?project=${project.id}`);
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  return (
    <div>
      <ProjectList onCreateProject={() => setCreateModalOpen(true)} />

      {/* Create Project Modal */}
      <Modal
        open={createModalOpen}
        modalHeading="Create New Project"
        modalLabel="New Project"
        primaryButtonText="Create"
        secondaryButtonText="Cancel"
        onRequestClose={() => {
          setCreateModalOpen(false);
          setProjectName('');
          setProjectDescription('');
        }}
        onRequestSubmit={handleCreateProject}
        primaryButtonDisabled={!projectName.trim() || isCreating}
      >
        <Form>
          <FormGroup legendText="">
            <TextInput
              id="project-name"
              labelText="Project Name"
              placeholder="e.g., Core Banking System"
              value={projectName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProjectName(e.target.value)}
              invalid={!!error}
              invalidText={error || ''}
              required
            />
          </FormGroup>
          <FormGroup legendText="">
            <TextArea
              id="project-description"
              labelText="Description (optional)"
              placeholder="Brief description of the project..."
              value={projectDescription}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setProjectDescription(e.target.value)}
              rows={4}
            />
          </FormGroup>
        </Form>
      </Modal>
    </div>
  );
}

// Made with Bob