'use client';

/**
 * Create Project Page
 *
 * Page for creating a new project.
 * After creation, redirects to the upload page.
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  TextInput,
  TextArea,
  Form,
  FormGroup,
  InlineNotification,
} from '@carbon/react';
import { ArrowLeft, Add } from '@carbon/icons-react';
import { useProjectOperations } from '@/lib/hooks/useProjects';

/**
 * Create Project Page Component
 */
export default function CreateProjectPage() {
  const router = useRouter();
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const { createProject, isCreating, error } = useProjectOperations();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!projectName.trim()) return;

    try {
      const project = await createProject(projectName.trim(), projectDescription.trim());
      // Navigate to upload page for the new project
      router.push(`/upload?project=${project.id}`);
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <Button
          kind="ghost"
          renderIcon={ArrowLeft}
          onClick={() => router.push('/projects')}
          className="mb-4"
        >
          Back to Projects
        </Button>
        
        <h1 className="text-4xl font-light mb-4 text-gray-900">
          Create New Project
        </h1>
        <p className="text-lg text-gray-600">
          Create a new project to analyze your mainframe code
        </p>
      </div>

      {error && (
        <InlineNotification
          kind="error"
          title="Error"
          subtitle={error}
          className="mb-6"
          onCloseButtonClick={() => {}}
        />
      )}

      <div className="max-w-2xl">
        <Form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <FormGroup legendText="">
              <TextInput
                id="project-name"
                labelText="Project Name"
                placeholder="e.g., Core Banking System"
                value={projectName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                  setProjectName(e.target.value)
                }
                invalid={!!error}
                invalidText={error || ''}
                required
                maxLength={100}
                helperText="Maximum 100 characters"
              />
            </FormGroup>

            <FormGroup legendText="">
              <TextArea
                id="project-description"
                labelText="Description (optional)"
                placeholder="Brief description of the project..."
                value={projectDescription}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => 
                  setProjectDescription(e.target.value)
                }
                rows={4}
                maxLength={500}
                helperText="Maximum 500 characters"
              />
            </FormGroup>

            <div className="flex gap-4 pt-4">
              <Button
                kind="primary"
                type="submit"
                renderIcon={Add}
                disabled={!projectName.trim() || isCreating}
              >
                {isCreating ? 'Creating...' : 'Create Project'}
              </Button>
              
              <Button
                kind="secondary"
                onClick={() => router.push('/projects')}
                disabled={isCreating}
              >
                Cancel
              </Button>
            </div>
          </div>
        </Form>

        <div className="mt-12 p-6 bg-gray-50 rounded-lg border border-gray-200">
          <h4 className="text-base font-semibold text-gray-900 mb-4">
            Next Steps:
          </h4>
          <ol className="text-sm text-gray-600 space-y-3 list-decimal list-inside">
            <li>Create your project with a descriptive name</li>
            <li>Upload a ZIP file containing your mainframe code</li>
            <li>Wait for the analysis to complete</li>
            <li>Review the insights and recommendations</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

// Made with Bob