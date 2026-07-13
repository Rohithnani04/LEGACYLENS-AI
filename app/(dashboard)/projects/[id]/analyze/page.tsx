/**
 * Analysis Trigger Page
 * Allows users to manually trigger code analysis
 */

'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Breadcrumb, BreadcrumbItem, InlineNotification, Loading } from '@carbon/react';
import { ArrowLeft, Play, Upload } from '@carbon/icons-react';
import { useProjectDetails } from '@/lib/hooks/useAnalysis';

interface AnalyzePageProps {
  params: Promise<{ id: string }>;
}

export default function AnalyzePage({ params }: AnalyzePageProps) {
  const { id: projectId } = use(params);
  const router = useRouter();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');
  const { details, isLoading: isLoadingProject } = useProjectDetails(projectId);
  
  const hasFiles = details?.files && details.files.length > 0;
  const canAnalyze = hasFiles && !isAnalyzing;

  const handleAnalyze = async () => {
    console.log('🎬 [Client] Starting analysis...');
    console.log('📋 [Client] Project ID:', projectId);
    
    setIsAnalyzing(true);
    setError(null);
    setProgress('Preparing analysis...');

    try {
      // Trigger analysis
      setProgress('Sending code to ICA Agent...');
      
      const apiUrl = `/api/projects/${projectId}/analyze`;
      console.log('📤 [Client] Calling API:', apiUrl);
      console.log('📤 [Client] Method: POST');
      
      const response = await fetch(apiUrl, {
        method: 'POST',
      });

      console.log('📥 [Client] Response status:', response.status);
      console.log('📥 [Client] Response OK:', response.ok);

      const data = await response.json();
      console.log('📊 [Client] Response data:', JSON.stringify(data, null, 2));

      // Display server logs in browser console
      if (data.logs && Array.isArray(data.logs)) {
        console.group('📋 Server Logs');
        data.logs.forEach((log: string) => console.log(log));
        console.groupEnd();
      }

      if (!data.success) {
        console.error('❌ [Client] Analysis failed:', data.error);
        
        // Show detailed error with logs
        if (data.logs) {
          console.group('❌ Error Details');
          console.error('Error message:', data.error);
          console.error('Server logs:', data.logs);
          console.groupEnd();
        }
        
        throw new Error(data.error || 'Analysis failed');
      }

      console.log('✅ [Client] Analysis successful!');
      setProgress('Analysis complete! Redirecting...');

      // Wait a moment then redirect to overview
      setTimeout(() => {
        console.log('🔄 [Client] Redirecting to overview...');
        router.push(`/projects/${projectId}/overview`);
      }, 1500);

    } catch (err: any) {
      console.error('💥 [Client] Error during analysis:', err);
      setError(err.message || 'Failed to start analysis');
      setIsAnalyzing(false);
      setProgress('');
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="mb-8">
        <Breadcrumb noTrailingSlash>
          <BreadcrumbItem href="/projects">Projects</BreadcrumbItem>
          <BreadcrumbItem href={`/projects/${projectId}/overview`}>
            Project Details
          </BreadcrumbItem>
          <BreadcrumbItem href={`/projects/${projectId}/analyze`} isCurrentPage>
            Analyze
          </BreadcrumbItem>
        </Breadcrumb>

        <div className="flex items-center justify-between mt-6">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900 mb-2">Start Code Analysis</h1>
            <p className="text-base text-gray-600">
              Analyze your mainframe codebase using ICA Agent
            </p>
          </div>
          <Button
            kind="secondary"
            size="lg"
            renderIcon={ArrowLeft}
            onClick={() => router.push(`/projects/${projectId}/overview`)}
          >
            Back to Overview
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 bg-white rounded-lg border border-gray-300 shadow-sm p-12 flex items-center justify-center">
        <div className="max-w-3xl w-full">
          {/* Error Message */}
          {error && (
            <div className="mb-6">
              <InlineNotification
                kind="error"
                title="Analysis Failed"
                subtitle={error}
                onClose={() => setError(null)}
                lowContrast
              />
            </div>
          )}

          {/* Analysis Info */}
          <div className="text-center">
            {isLoadingProject ? (
              <div className="py-12">
                <Loading description="Loading project details..." withOverlay={false} />
              </div>
            ) : !hasFiles ? (
              <div className="py-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                  No Files Uploaded
                </h2>
                <p className="text-base text-gray-600 mb-8">
                  Please upload your mainframe codebase before starting analysis.
                </p>
                <Button
                  kind="primary"
                  size="lg"
                  renderIcon={Upload}
                  onClick={() => router.push(`/projects/${projectId}/overview`)}
                >
                  Upload Files
                </Button>
              </div>
            ) : (
              <div style={{ paddingTop: '16px', paddingBottom: '16px' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#111827', marginBottom: '24px', textAlign: 'center' }}>
                  Ready to Analyze Your Code
                </h2>
                <p style={{ fontSize: '1rem', color: '#4B5563', marginBottom: '32px', lineHeight: 1.625, textAlign: 'center' }}>
                  The ICA Agent will analyze your mainframe codebase and provide:
                </p>
                <ul style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '16px',
                  marginBottom: '40px',
                  maxWidth: '36rem',
                  marginLeft: 'auto',
                  marginRight: 'auto',
                  backgroundColor: '#F9FAFB',
                  borderRadius: '8px',
                  padding: '32px',
                  border: '1px solid #E5E7EB',
                  listStyle: 'none'
                }}>
                  <li style={{ display: 'flex', alignItems: 'flex-start', padding: '2px', width: '100%' }}>
                    <span style={{ color: '#2563EB', marginRight: '12px', fontSize: '1.125rem', fontWeight: 600, marginTop: '2px' }}>✓</span>
                    <span style={{ color: '#374151', lineHeight: 1.625, padding: '4px 8px' }}>Code structure and architecture analysis</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'flex-start', padding: '2px', width: '100%' }}>
                    <span style={{ color: '#2563EB', marginRight: '12px', fontSize: '1.125rem', fontWeight: 600, marginTop: '2px' }}>✓</span>
                    <span style={{ color: '#374151', lineHeight: 1.625, padding: '4px 8px' }}>Dependency mapping and visualization</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'flex-start', padding: '2px', width: '100%' }}>
                    <span style={{ color: '#2563EB', marginRight: '12px', fontSize: '1.125rem', fontWeight: 600, marginTop: '2px' }}>✓</span>
                    <span style={{ color: '#374151', lineHeight: 1.625, padding: '4px 8px' }}>Code quality analysis with ICA rules</span>
                  </li>
                  <li style={{ display: 'flex', alignItems: 'flex-start', padding: '2px', width: '100%' }}>
                    <span style={{ color: '#2563EB', marginRight: '12px', fontSize: '1.125rem', fontWeight: 600, marginTop: '2px' }}>✓</span>
                    <span style={{ color: '#374151', lineHeight: 1.625, padding: '4px 8px' }}>Enterprise-aware modernization recommendations</span>
                  </li>
                </ul>

                {/* Progress */}
                {isAnalyzing && (
                  <div style={{
                    marginBottom: '32px',
                    paddingTop: '24px',
                    paddingBottom: '24px',
                    backgroundColor: '#EFF6FF',
                    borderRadius: '8px',
                    border: '1px solid #BFDBFE',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Loading description={progress} withOverlay={false} />
                    <p style={{ fontSize: '0.875rem', color: '#374151', marginTop: '16px', fontWeight: 500, textAlign: 'center' }}>{progress}</p>
                  </div>
                )}

                {/* Analyze Button */}
                <div style={{ marginTop: '48px', textAlign: 'center' }}>
                  <Button
                    kind="primary"
                    size="xl"
                    renderIcon={Play}
                    onClick={handleAnalyze}
                    disabled={!canAnalyze}
                  >
                    {isAnalyzing ? 'Analyzing...' : 'Start Analysis'}
                  </Button>
                </div>

                {!isAnalyzing && (
                  <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: '24px', lineHeight: 1.625, textAlign: 'center' }}>
                    Analysis typically takes 2-5 minutes depending on codebase size
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
