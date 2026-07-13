/**
 * Chat Page
 * AI chat interface powered by ICA Agent
 */

'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Breadcrumb, BreadcrumbItem } from '@carbon/react';
import { ArrowLeft } from '@carbon/icons-react';

interface ChatPageProps {
  params: Promise<{ id: string }>;
}

export default function ChatPage({ params }: ChatPageProps) {
  const { id: projectId } = use(params);
  const router = useRouter();

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <Breadcrumb noTrailingSlash>
          <BreadcrumbItem href="/projects">Projects</BreadcrumbItem>
          <BreadcrumbItem href={`/projects/${projectId}/overview`}>
            Project Details
          </BreadcrumbItem>
          <BreadcrumbItem href={`/projects/${projectId}/chat`} isCurrentPage>
            AI Chat
          </BreadcrumbItem>
        </Breadcrumb>

        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">AI Chat with ICA Agent</h1>
            <p className="text-gray-600 mt-1">
              Ask questions about your codebase and get enterprise-aware insights
            </p>
          </div>
          <Button
            kind="secondary"
            size="md"
            renderIcon={ArrowLeft}
            onClick={() => router.push(`/projects/${projectId}/overview`)}
          >
            Back to Overview
          </Button>
        </div>
      </div>

      {/* Chat Interface - Coming Soon */}
      <div className="flex-1 bg-white rounded-lg border border-gray-300 p-6 overflow-hidden flex items-center justify-center">
        <div className="text-center text-gray-500">
          <p className="text-lg font-medium">Chat Interface Coming Soon</p>
          <p className="mt-2">AI-powered chat with ICA Agent will be available here</p>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
