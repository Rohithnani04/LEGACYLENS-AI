'use client';

/**
 * Chat Window Component
 * Phase 6.3 Implementation
 * 
 * Main chat interface with messages and input
 */

import React, { useEffect, useRef } from 'react';
import { useChatContext } from '@/lib/context/ChatContext';
import { useProjectContext } from '@/lib/context/ProjectContext';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';

interface ChatWindowProps {
  onClose: () => void;
}

export default function ChatWindow({ onClose }: ChatWindowProps) {
  const { session, isLoading, error, isMaximized, toggleMaximize } = useChatContext();
  const { currentProject } = useProjectContext();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatWindowRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.messages]);

  // Prevent page scroll when mouse is inside maximized chat window
  useEffect(() => {
    if (!isMaximized || !chatWindowRef.current) return;

    const handleWheel = (e: WheelEvent) => {
      e.stopPropagation();
    };

    const chatWindow = chatWindowRef.current;
    chatWindow.addEventListener('wheel', handleWheel, { passive: true });

    return () => {
      chatWindow.removeEventListener('wheel', handleWheel);
    };
  }, [isMaximized]);

  return (
    <div
      ref={chatWindowRef}
      className={`chat-window ${isMaximized ? 'maximized' : ''}`}
    >
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-content">
          <div className="chat-header-icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M17.74 30L16 29l4-7h6a2 2 0 002-2V8a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h9v2H6a4 4 0 01-4-4V8a4 4 0 014-4h20a4 4 0 014 4v12a4 4 0 01-4 4h-4.84z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div className="chat-header-text">
            <h3 className="chat-title">AI Assistant</h3>
            <p className="chat-subtitle">{currentProject?.name}</p>
          </div>
        </div>
        <div className="chat-header-actions">
          <button
            className="chat-maximize-button"
            onClick={toggleMaximize}
            aria-label={isMaximized ? "Minimize chat" : "Maximize chat"}
            title={isMaximized ? "Minimize" : "Maximize for detailed responses"}
          >
            {isMaximized ? (
              <svg
                width="16"
                height="16"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4 18v10h10v-2H6v-8H4zM22 4v2h8v8h2V4H22z"
                  fill="currentColor"
                />
              </svg>
            ) : (
              <svg
                width="16"
                height="16"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4 4v10h2V6h8V4H4zM28 18v10h-10v-2h8v-8h2z"
                  fill="currentColor"
                />
              </svg>
            )}
          </button>
          <button
            className="chat-close-button"
            onClick={onClose}
            aria-label="Close chat"
            title="Close chat"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M24 9.4L22.6 8 16 14.6 9.4 8 8 9.4l6.6 6.6L8 22.6 9.4 24l6.6-6.6 6.6 6.6 1.4-1.4-6.6-6.6L24 9.4z"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {!session?.messages.length ? (
          <div className="chat-empty-state">
            <div className="chat-empty-icon">
              <svg
                width="48"
                height="48"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M17.74 30L16 29l4-7h6a2 2 0 002-2V8a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h9v2H6a4 4 0 01-4-4V8a4 4 0 014-4h20a4 4 0 014 4v12a4 4 0 01-4 4h-4.84z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <h4>Start a conversation</h4>
            <p>Ask me about your project's analysis, modernization strategies, or technical recommendations.</p>
          </div>
        ) : (
          <>
            {session.messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            
            {/* Typing indicator */}
            {isLoading && (
              <div className="chat-message assistant">
                <div className="chat-message-content">
                  <div className="chat-typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </>
        )}

        {/* Error message */}
        {error && (
          <div className="chat-error">
            <svg
              width="16"
              height="16"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16 2C8.3 2 2 8.3 2 16s6.3 14 14 14 14-6.3 14-14S23.7 2 16 2zm0 26C9.4 28 4 22.6 4 16S9.4 4 16 4s12 5.4 12 12-5.4 12-12 12z"
                fill="currentColor"
              />
              <path
                d="M15 10h2v11h-2zM16 25a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"
                fill="currentColor"
              />
            </svg>
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput disabled={isLoading} />
    </div>
  );
}

// Made with Bob
