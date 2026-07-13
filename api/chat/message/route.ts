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
    const { session_id, project_id, message } = body;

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

    // Send message to ICA Agent
    console.log('[Chat API] Sending message to ICA Agent...');
    console.log('[Chat API] Session ID:', session_id);
    console.log('[Chat API] Project ID:', project_id);
    console.log('[Chat API] Message:', message.substring(0, 100) + '...');

    // Use the analyzeCode method with session_id to maintain context
    const response = await icaClient.analyzeCode({
      projectId: project_id,
      files: [], // Empty for chat
      sessionId: session_id,
      options: {
        includeRecommendations: false,
        analyzeDependencies: false,
        calculateTechnicalDebt: false,
      },
    });

    // For chat, we need to send the message directly
    // Create a chat-specific payload
    const crypto = require('crypto');
    const axios = require('axios');
    
    const chatPayload = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: message,
      session_id: session_id,
    };

    console.log('[Chat API] Sending chat payload:', chatPayload);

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
