/**
 * Chat Message API Route
 * Phase 6.3 Implementation
 * 
 * Sends messages to ICA Agent and returns responses
 */

import { NextRequest, NextResponse } from 'next/server';
import { ICAAgentClient } from '@/lib/services/ica-agent';
import type { ChatMessageRequest, ChatMessageResponse } from '@/lib/types/chat';

// Initialize ICA Agent client
const icaClient = new ICAAgentClient({
  apiUrl: process.env.ICA_AGENT_API_URL || '',
  apiKey: process.env.ICA_AGENT_API_KEY || '',
  timeout: 120000, // 2 minutes
  maxRetries: 3,
});

export async function POST(request: NextRequest) {
  try {
    const body: ChatMessageRequest = await request.json();
    const { session_id, project_id, message, is_maximized } = body;

    if (!session_id || !project_id || !message) {
      return NextResponse.json(
        {
          success: false,
          error: 'session_id, project_id, and message are required',
        } as ChatMessageResponse,
        { status: 400 }
      );
    }

    // Validate message length
    if (message.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          error: 'Message too long (max 2000 characters)',
        } as ChatMessageResponse,
        { status: 400 }
      );
    }

    // Get project context for the chat
    const { projectDb, fileDb, analysisDb } = require('@/lib/db/sqlite');
    const { getProjectNodes, getProjectEdges } = require('@/lib/db/sqlite-graph');
    const fs = require('fs');
    const path = require('path');
    
    const project = projectDb.getById(project_id);
    const files = fileDb.getByProjectId(project_id);
    const analysis = analysisDb.getByProjectId(project_id);

    // Build context summary
    const fileStats = files.reduce((acc: any, file: any) => {
      const type = file.file_type;
      if (!acc[type]) {
        acc[type] = { count: 0, total_size: 0 };
      }
      acc[type].count++;
      acc[type].total_size += file.size_bytes || 0;
      return acc;
    }, {});

    const fileTypeSummary = Object.entries(fileStats)
      .map(([type, stats]: [string, any]) => `${stats.count} ${type} files`)
      .join(', ');

    // Get detailed analysis data if available
    let analysisContext = '';
    if (analysis && analysis.analysis_data) {
      try {
        const analysisData = typeof analysis.analysis_data === 'string'
          ? JSON.parse(analysis.analysis_data)
          : analysis.analysis_data;
        
        if (analysisData.recommendations) {
          analysisContext += `\n\nRECOMMENDATIONS AVAILABLE:\n${JSON.stringify(analysisData.recommendations, null, 2)}`;
        }
        
        if (analysisData.technical_debt) {
          analysisContext += `\n\nTECHNICAL DEBT:\n${JSON.stringify(analysisData.technical_debt, null, 2)}`;
        }
      } catch (e) {
        console.error('Failed to parse analysis data:', e);
      }
    }

    // Get dependency graph data
    let dependencyContext = '';
    try {
      const nodes = getProjectNodes(project_id);
      const edges = getProjectEdges(project_id);
      
      if (nodes.length > 0) {
        dependencyContext = `\n\nDEPENDENCY GRAPH (${nodes.length} nodes, ${edges.length} connections):`;
        dependencyContext += `\nNodes: ${nodes.map((n: any) => `${n.label} (${n.type})`).join(', ')}`;
        dependencyContext += `\nKey Dependencies: ${edges.slice(0, 10).map((e: any) => `${e.source} → ${e.target}`).join(', ')}`;
      }
    } catch (e) {
      console.error('Failed to get graph data:', e);
    }

    // Get file contents for code files (limit to prevent token overflow)
    let fileContents = '';
    const codeFiles = files.filter((f: any) =>
      ['COBOL', 'JCL', 'COPYBOOK', 'PROC', 'SAS'].includes(f.file_type)
    ).slice(0, 10); // Limit to 10 files to prevent token overflow
    
    for (const file of codeFiles) {
      try {
        const filePath = path.join(process.cwd(), '..', 'uploads', project_id, file.file_path);
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf-8');
          // Limit each file to 500 lines to prevent token overflow
          const lines = content.split('\n').slice(0, 500);
          fileContents += `\n\n=== FILE: ${file.file_path} (${file.file_type}) ===\n${lines.join('\n')}\n`;
        }
      } catch (e) {
        console.error(`Failed to read file ${file.file_path}:`, e);
      }
    }
    
    // Get file list with details
    const fileList = files.slice(0, 20).map((f: any) =>
      `- ${f.file_path} (${f.file_type}, ${f.size_bytes} bytes)`
    ).join('\n');

    // Adjust response style based on window size
    const responseStyle = is_maximized
      ? `Provide detailed, comprehensive responses with examples and explanations.
You can use multiple paragraphs, code snippets, and detailed breakdowns.`
      : `Keep responses VERY BRIEF (2-3 sentences max).
Be concise but helpful.`;

    const contextPrompt = `You are a specialized AI assistant for the "${project.name}" legacy system modernization project.

PROJECT DATA LOADED:
- ${files.length} files: ${fileTypeSummary}
- Status: ${project.status}
- Analysis: ${analysis ? analysis.status : 'Not performed'}

FILES IN PROJECT:
${fileList}
${files.length > 20 ? `... and ${files.length - 20} more files` : ''}
${dependencyContext}
${analysisContext}

ACTUAL FILE CONTENTS (First ${codeFiles.length} code files):
${fileContents}

WINDOW SIZE: ${is_maximized ? 'MAXIMIZED (800x600)' : 'SMALL (300x500)'}

CRITICAL INSTRUCTIONS:
${responseStyle}
- You HAVE the full codebase, dependencies, and analysis loaded
- Reference specific files, dependencies, or recommendations when relevant
- Be conversational and helpful

SCOPE RESTRICTION:
- ONLY answer questions about THIS PROJECT (${project.name})
- If asked about unrelated topics (Python scripts, general programming, etc.), politely redirect:
  "I'm specifically here to help with the ${project.name} project. I can help you understand the COBOL/JCL code, dependencies, modernization strategies, or technical debt. What would you like to know about this project?"
- Stay focused on: code analysis, dependencies, modernization, migration, technical debt, architecture

User: ${message}

Response:`;

    // Send message to ICA Agent
    console.log('[Chat API] Sending message to ICA Agent...');
    console.log('[Chat API] Session ID:', session_id);
    console.log('[Chat API] Project ID:', project_id);
    console.log('[Chat API] Message:', message.substring(0, 100) + '...');

    // Send chat message directly to ICA Agent
    const axios = require('axios');
    
    const chatPayload = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: contextPrompt,
      session_id: session_id,
    };

    console.log('[Chat API] Sending chat payload with project context');

    const apiResponse = await axios.post(
      process.env.ICA_AGENT_API_URL,
      chatPayload,
      {
        headers: {
          'x-api-key': process.env.ICA_AGENT_API_KEY,
          'Content-Type': 'application/json',
        },
        timeout: 120000,
      }
    );

    console.log('[Chat API] ICA Agent response received');

    // Extract response text (same logic as ica-agent.ts)
    let responseText = '';
    let icaRulesCited: string[] = [];

    try {
      if (apiResponse.data.outputs &&
          Array.isArray(apiResponse.data.outputs) &&
          apiResponse.data.outputs.length > 0) {
        
        const outputs = apiResponse.data.outputs[0];
        
        if (outputs.outputs &&
            Array.isArray(outputs.outputs) &&
            outputs.outputs.length > 0) {
          
          const messageData = outputs.outputs[0].results.message;
          
          // Extract text
          let text = messageData.data?.text || messageData.text;
          
          if (text) {
            // Replace problematic Unicode characters
            text = text.replace(/\u2011/g, '-');   // non-breaking hyphen
            text = text.replace(/\u2013/g, '-');   // en dash
            text = text.replace(/\u2014/g, '--');  // em dash
            
            responseText = text.trim();
          } else {
            responseText = 'Error: No text content in response';
          }

          // Extract ICA rules cited (if available)
          if (messageData.ica_rules_cited) {
            icaRulesCited = messageData.ica_rules_cited;
          }
        } else {
          responseText = 'Error: API returned empty outputs array';
        }
      } else {
        responseText = 'Error: Invalid response structure';
      }
    } catch (error: any) {
      console.error('[Chat API] Error extracting response:', error);
      responseText = 'Error: Failed to parse API response';
    }

    // Return formatted response
    return NextResponse.json({
      success: true,
      message: {
        id: `assistant_${Date.now()}`,
        content: responseText,
        ica_rules_cited: icaRulesCited,
        timestamp: new Date().toISOString(),
      },
    } as ChatMessageResponse);

  } catch (error: any) {
    console.error('[Chat API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to send message',
      } as ChatMessageResponse,
      { status: 500 }
    );
  }
}

// Made with Bob
