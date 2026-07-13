'use client';

/**
 * Chat Message Component
 * Phase 6.3 Implementation
 * 
 * Displays individual chat messages with markdown support
 */

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatMessage as ChatMessageType } from '@/lib/types/chat';

interface ChatMessageProps {
  message: ChatMessageType;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const timestamp = new Date(message.timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className={`chat-message ${isUser ? 'user' : 'assistant'}`}>
      <div className="chat-message-content">
        {isUser ? (
          <p>{message.content}</p>
        ) : (
          <div className="chat-message-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
      
      <div className="chat-message-footer">
        <span className="chat-message-timestamp">{timestamp}</span>
        
        {/* ICA Rules Cited */}
        {message.ica_rules_cited && message.ica_rules_cited.length > 0 && (
          <div className="chat-message-rules">
            {message.ica_rules_cited.map((rule, index) => (
              <span key={index} className="chat-rule-badge" title={rule}>
                {rule}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Made with Bob
