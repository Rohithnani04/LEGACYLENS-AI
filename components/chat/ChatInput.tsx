'use client';

/**
 * Chat Input Component
 * Phase 6.3 Implementation
 * 
 * Text input for sending messages with keyboard shortcuts
 */

import React, { useState, useRef, KeyboardEvent } from 'react';
import { useChatContext } from '@/lib/context/ChatContext';

interface ChatInputProps {
  disabled?: boolean;
}

const MAX_MESSAGE_LENGTH = 2000;

export default function ChatInput({ disabled = false }: ChatInputProps) {
  const { sendMessage, isLoading } = useChatContext();
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async () => {
    if (!message.trim() || isLoading || disabled) return;

    const messageToSend = message.trim();
    setMessage('');
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    await sendMessage(messageToSend);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter to send, Shift+Enter for new line
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= MAX_MESSAGE_LENGTH) {
      setMessage(value);
      
      // Auto-resize textarea
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
      }
    }
  };

  const remainingChars = MAX_MESSAGE_LENGTH - message.length;
  const showCharCount = remainingChars < 200;

  return (
    <div className="chat-input-container">
      <div className="chat-input-wrapper">
        <textarea
          ref={textareaRef}
          className="chat-input"
          placeholder="Ask about your project..."
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled || isLoading}
          rows={1}
          aria-label="Chat message input"
        />
        
        <button
          className="chat-send-button"
          onClick={handleSubmit}
          disabled={!message.trim() || isLoading || disabled}
          aria-label="Send message"
          title="Send message (Enter)"
        >
          {isLoading ? (
            <svg
              className="chat-loading-spinner"
              width="20"
              height="20"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="16"
                cy="16"
                r="12"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="60"
                strokeDashoffset="20"
              />
            </svg>
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3 3l25 13L3 29l6-13z"
                fill="currentColor"
              />
            </svg>
          )}
        </button>
      </div>
      
      {/* Character count */}
      {showCharCount && (
        <div className={`chat-char-count ${remainingChars < 50 ? 'warning' : ''}`}>
          {remainingChars} characters remaining
        </div>
      )}
      
      {/* Hint */}
      <div className="chat-input-hint">
        Press <kbd>Enter</kbd> to send, <kbd>Shift+Enter</kbd> for new line
      </div>
    </div>
  );
}

// Made with Bob
