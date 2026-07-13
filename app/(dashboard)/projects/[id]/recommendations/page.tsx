'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@carbon/react';
import { ArrowLeft } from '@carbon/icons-react';
import { useProjectContext } from '@/lib/context/ProjectContext';
import RecommendationsList from '@/components/recommendations/RecommendationsList';

interface RecommendationsPageProps {
  params: Promise<{ id: string }>;
}

export default function RecommendationsPage({ params }: RecommendationsPageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { setCurrentProject } = useProjectContext();

  // Set current project for chat bubble
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`/api/projects/${id}`);
        const data = await response.json();
        if (data.success && data.project) {
          setCurrentProject(data.project);
        }
      } catch (error) {
        console.error('Failed to fetch project:', error);
      }
    };

    fetchProject();

    return () => {
      setCurrentProject(null);
    };
  }, [id, setCurrentProject]);

  return (
    <div style={{ paddingTop: '24px', paddingBottom: '24px', paddingLeft: '24px', paddingRight: '0' }}>
      <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '8px' }}>
            Modernization Recommendations
          </h2>
          <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px' }}>
            AI-powered modernization strategy and migration roadmap
          </p>
        </div>
        <Button
          kind="secondary"
          size="md"
          renderIcon={ArrowLeft}
          onClick={() => router.push(`/projects/${id}/overview`)}
        >
          Back to Overview
        </Button>
      </div>

      {/* Main Content */}
      <RecommendationsList projectId={id} />
    </div>
  );
}

// Made with Bob
