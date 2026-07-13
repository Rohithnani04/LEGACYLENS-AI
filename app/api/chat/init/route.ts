/**
 * Chat Initialization API Route
 * Phase 6.3 Implementation
 *
 * Initializes a new chat session with project context
 */

import { NextRequest, NextResponse } from 'next/server';
import { projectDb, fileDb, analysisDb } from '@/lib/db/sqlite';
import type { ChatInitRequest, ChatInitResponse } from '@/lib/types/chat';

export async function POST(request: NextRequest) {
  try {
    const body: ChatInitRequest = await request.json();
    const { project_id } = body;

    console.log('[Chat Init] Request received for project:', project_id);

    if (!project_id) {
      console.error('[Chat Init] Missing project_id');
      return NextResponse.json(
        {
          success: false,
          error: 'project_id is required',
        } as ChatInitResponse,
        { status: 400 }
      );
    }

    // Get project details from database
    console.log('[Chat Init] Fetching project from database...');
    const project = projectDb.getById(project_id);

    if (!project) {
      console.error('[Chat Init] Project not found:', project_id);
      return NextResponse.json(
        {
          success: false,
          error: 'Project not found',
        } as ChatInitResponse,
        { status: 404 }
      );
    }

    console.log('[Chat Init] Project found:', project.name);

    // Get file statistics
    console.log('[Chat Init] Fetching files...');
    const files = fileDb.getByProjectId(project_id);
    console.log('[Chat Init] Files found:', files.length);
    
    // Group files by type
    const fileStats = files.reduce((acc: any, file: any) => {
      const type = file.file_type;
      if (!acc[type]) {
        acc[type] = { count: 0, total_size: 0 };
      }
      acc[type].count++;
      acc[type].total_size += file.size_bytes || 0;
      return acc;
    }, {});

    // Get analysis summary if available
    console.log('[Chat Init] Fetching analysis...');
    const analysis = analysisDb.getByProjectId(project_id);
    console.log('[Chat Init] Analysis found:', !!analysis);

    // Build context summary
    const fileTypeSummary = Object.entries(fileStats)
      .map(([type, stats]: [string, any]) => `${stats.count} ${type} files`)
      .join(', ');

    const totalFiles = files.length;
    const totalSize = Object.values(fileStats).reduce((sum: number, stats: any) => sum + stats.total_size, 0);

    const contextSummary = `Project: ${project.name}
Description: ${project.description || 'No description'}
Files: ${totalFiles} files (${fileTypeSummary})
Total Size: ${(totalSize / 1024).toFixed(2)} KB
Status: ${project.status}
${analysis ? `Analysis Status: ${analysis.status}` : 'Analysis: Not yet performed'}`;

    // Generate session ID (will be used for ICA Agent)
    console.log('[Chat Init] Generating session IDs...');
    const sessionId = globalThis.crypto.randomUUID();
    const chatSessionId = globalThis.crypto.randomUUID();
    console.log('[Chat Init] Session created:', chatSessionId);

    // Return session info
    const response = {
      success: true,
      session: {
        id: chatSessionId,
        session_id: sessionId,
        project_id: project_id,
        context_summary: contextSummary,
      },
    } as ChatInitResponse;

    console.log('[Chat Init] Returning success response');
    return NextResponse.json(response);

  } catch (error: any) {
    console.error('[Chat Init] ERROR:', error);
    console.error('[Chat Init] Error stack:', error.stack);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to initialize chat',
      } as ChatInitResponse,
      { status: 500 }
    );
  }
}

// Made with Bob
