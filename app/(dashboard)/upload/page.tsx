'use client';

/**
 * Upload Page
 *
 * Page for uploading files to a project.
 * Handles both new project creation and uploading to existing projects.
 */

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, InlineNotification } from '@carbon/react';
import { ArrowLeft } from '@carbon/icons-react';
import { UploadForm } from '@/components/projects/UploadForm';
import { useProject } from '@/lib/hooks/useProjects';
import LoadingState from '@/components/ui/LoadingState';
import ErrorState from '@/components/ui/ErrorState';

function UploadPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get('project');
  
  const { project, isLoading, isError } = useProject(projectId);
  const [uploadComplete, setUploadComplete] = useState(false);

  // Redirect if no project ID
  useEffect(() => {
    if (!projectId) {
      router.push('/projects');
    }
  }, [projectId, router]);

  const handleUploadComplete = () => {
    setUploadComplete(true);
    // Redirect to project overview after a short delay
    setTimeout(() => {
      router.push(`/projects/${projectId}/overview`);
    }, 2000);
  };

  if (!projectId) {
    return null;
  }

  if (isLoading) {
    return <LoadingState message="Loading project..." />;
  }

  if (isError || !project) {
    return (
      <div>
        <ErrorState
          title="Project Not Found"
          message="The project you're trying to upload to doesn't exist."
          showRetry={false}
        />
        <div className="flex justify-center mt-4">
          <Button
            kind="primary"
            onClick={() => router.push('/projects')}
          >
            Back to Projects
          </Button>
        </div>
      </div>
    );
  }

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
          Upload Files
        </h1>
        <p className="text-lg text-gray-600">
          Upload a ZIP file containing mainframe code for project: <strong>{project.name}</strong>
        </p>
      </div>

      {uploadComplete && (
        <InlineNotification
          kind="success"
          title="Upload Complete"
          subtitle="Redirecting to project overview..."
          hideCloseButton
          className="mb-6"
        />
      )}

      <div className="max-w-4xl">
        <UploadForm
          projectId={projectId}
          onUploadComplete={handleUploadComplete}
        />
      </div>
    </div>
  );
}

/**
 * Upload Page Component
 */
export default function UploadPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading upload page..." />}>
      <UploadPageContent />
    </Suspense>
  );
}

// Made with Bob