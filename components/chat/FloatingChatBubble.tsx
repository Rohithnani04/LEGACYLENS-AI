'use client';

/**
 * Floating Chat Bubble Component
 * Phase 6.3 Implementation
 * 
 * Main component that renders the floating chat bubble and window
 */

import React, { useEffect, useRef } from 'react';
import { useChatContext } from '@/lib/context/ChatContext';
import { useProjectContext } from '@/lib/context/ProjectContext';
import ChatWindow from './ChatWindow';
import '@/styles/chat.css';

export default function FloatingChatBubble() {
  const { isOpen, openChat, closeChat } = useChatContext();
  const { currentProject } = useProjectContext();
  const bubbleRef = useRef<HTMLDivElement>(null);

  // Handle click outside to close
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (bubbleRef.current && !bubbleRef.current.contains(event.target as Node)) {
        closeChat();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, closeChat]);

  // Only show chat bubble when viewing a project AND analysis is completed
  if (!currentProject || currentProject.status !== 'completed') {
    return null;
  }

  return (
    <div className="floating-chat-bubble" ref={bubbleRef}>
      {isOpen ? (
        <ChatWindow onClose={closeChat} />
      ) : (
        <button
          className="chat-bubble-icon"
          onClick={openChat}
          aria-label="Open AI Chat"
          title="Chat with AI Assistant"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M17.74 30L16 29l4-7h6a2 2 0 002-2V8a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h9v2H6a4 4 0 01-4-4V8a4 4 0 014-4h20a4 4 0 014 4v12a4 4 0 01-4 4h-4.84z"
              fill="white"
            />
            <path
              d="M8 10h16v2H8zM8 16h10v2H8z"
              fill="white"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

// Made with Bob
