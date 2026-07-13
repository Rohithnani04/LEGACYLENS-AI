'use client';

/**
 * Chat Context Provider
 * Phase 6.3 Implementation
 *
 * Provides global chat state management with session persistence.
 * Manages floating chat bubble state and ICA Agent interactions.
 */

import React, { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react';
import { useProjectContext } from './ProjectContext';
import type { ChatSession, ChatMessage, ChatContextValue } from '../types/chat';

/**
 * Storage key prefix for chat sessions
 */
const STORAGE_KEY_PREFIX = 'legacylens_chat_';

/**
 * Maximum number of messages to store (prevent storage overflow)
 */
const MAX_MESSAGES = 50;

/**
 * Create context with default values
 */
const ChatContext = createContext<ChatContextValue | undefined>(undefined);

/**
 * Chat Context Provider Props
 */
interface ChatProviderProps {
  children: ReactNode;
}

/**
 * Chat Context Provider Component
 */
export function ChatProvider({ children }: ChatProviderProps) {
  const { currentProject } = useProjectContext();
  const [session, setSession] = useState<ChatSession | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const greetingSentRef = useRef<Set<string>>(new Set());
  const greetingInProgressRef = useRef<Set<string>>(new Set());
  const initializingRef = useRef<Set<string>>(new Set());

  /**
   * Get storage key for current project
   */
  const getStorageKey = useCallback((projectId: string): string => {
    return `${STORAGE_KEY_PREFIX}${projectId}`;
  }, []);

  /**
   * Load session from sessionStorage
   */
  const loadSessionFromStorage = useCallback((projectId: string): ChatSession | null => {
    try {
      const key = getStorageKey(projectId);
      const stored = sessionStorage.getItem(key);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (err) {
      console.error('Failed to load chat session from storage:', err);
    }
    return null;
  }, [getStorageKey]);

  /**
   * Save session to sessionStorage
   */
  const saveSessionToStorage = useCallback((session: ChatSession) => {
    try {
      const key = getStorageKey(session.project_id);
      // Limit message history to prevent storage overflow
      const limitedSession = {
        ...session,
        messages: session.messages.slice(-MAX_MESSAGES),
      };
      sessionStorage.setItem(key, JSON.stringify(limitedSession));
    } catch (err) {
      console.error('Failed to save chat session to storage:', err);
      // If storage quota exceeded, try clearing old messages
      if (err instanceof Error && err.name === 'QuotaExceededError') {
        try {
          const limitedSession = {
            ...session,
            messages: session.messages.slice(-20), // Keep only last 20 messages
          };
          sessionStorage.setItem(getStorageKey(session.project_id), JSON.stringify(limitedSession));
        } catch (retryErr) {
          console.error('Failed to save even with reduced messages:', retryErr);
        }
      }
    }
  }, [getStorageKey]);

  /**
   * Clear session from storage
   */
  const clearSessionFromStorage = useCallback((projectId: string) => {
    try {
      const key = getStorageKey(projectId);
      sessionStorage.removeItem(key);
    } catch (err) {
      console.error('Failed to clear chat session from storage:', err);
    }
  }, [getStorageKey]);

  /**
   * Initialize chat session with project context
   */
  const initializeSession = useCallback(async (projectId: string, keepLoading = false): Promise<ChatSession | null> => {
    // Prevent duplicate initialization
    if (initializingRef.current.has(projectId)) {
      console.log('[Chat] Already initializing session for project:', projectId);
      return null;
    }

    initializingRef.current.add(projectId);
    if (!keepLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await fetch('/api/chat/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId }),
      });

      if (!response.ok) {
        throw new Error('Failed to initialize chat session');
      }

      const data = await response.json();
      if (!data.success || !data.session) {
        throw new Error(data.error || 'Failed to initialize chat session');
      }

      const newSession: ChatSession = {
        id: data.session.id,
        project_id: projectId,
        session_id: data.session.session_id,
        messages: [],
        initialized: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setSession(newSession);
      saveSessionToStorage(newSession);
      
      return newSession;
    } catch (err: any) {
      console.error('Failed to initialize chat session:', err);
      setError(err.message || 'Failed to initialize chat');
      return null;
    } finally {
      if (!keepLoading) {
        setIsLoading(false);
      }
      initializingRef.current.delete(projectId);
    }
  }, [saveSessionToStorage]);

  /**
   * Send message to ICA Agent
   */
  const sendMessage = useCallback(async (message: string) => {
    if (!currentProject?.id) {
      setError('No project selected');
      return;
    }

    if (!message.trim()) {
      return;
    }

    // Set loading BEFORE initialization to show indicator immediately
    setIsLoading(true);
    setError(null);

    try {
      // Initialize session if not exists
      let currentSession = session;
      if (!currentSession) {
        // Keep loading state during initialization
        currentSession = await initializeSession(currentProject.id, true);
        if (!currentSession) {
          throw new Error('Failed to initialize chat session');
        }
      }

      // Add user message
      const userMessage: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      };

      const updatedSession = {
        ...currentSession,
        messages: [...currentSession.messages, userMessage],
        updated_at: new Date().toISOString(),
      };

      setSession(updatedSession);
      saveSessionToStorage(updatedSession);

      // Send to API with window size context
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: currentSession.session_id,
          project_id: currentProject.id,
          message: message,
          is_maximized: isMaximized,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      if (!data.success || !data.message) {
        throw new Error(data.error || 'Failed to get response');
      }

      // Add assistant message
      const assistantMessage: ChatMessage = {
        id: data.message.id,
        role: 'assistant',
        content: data.message.content,
        timestamp: data.message.timestamp,
        ica_rules_cited: data.message.ica_rules_cited,
      };

      const finalSession = {
        ...updatedSession,
        messages: [...updatedSession.messages, assistantMessage],
        updated_at: new Date().toISOString(),
      };

      setSession(finalSession);
      saveSessionToStorage(finalSession);
    } catch (err: any) {
      console.error('Failed to send message:', err);
      setError(err.message || 'Failed to send message');
    } finally {
      setIsLoading(false);
    }
  }, [currentProject, session, initializeSession, saveSessionToStorage]);

  /**
   * Open chat window
   */
  const openChat = useCallback(async () => {
    setIsOpen(true);
    
    // Send greeting if session exists but no messages yet
    if (session && session.messages.length === 0 && currentProject?.id) {
      if (!greetingSentRef.current.has(session.session_id) &&
          !greetingInProgressRef.current.has(session.session_id)) {
        
        greetingSentRef.current.add(session.session_id);
        greetingInProgressRef.current.add(session.session_id);
        
        setTimeout(async () => {
          try {
            setIsLoading(true);
            const greetingResponse = await fetch('/api/chat/message', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                session_id: session.session_id,
                project_id: currentProject.id,
                message: 'Greet the user briefly (2-3 sentences max). Mention the project name and file count, then ask what they need help with.',
                is_maximized: false,
              }),
            });

            if (greetingResponse.ok) {
              const greetingData = await greetingResponse.json();
              if (greetingData.success && greetingData.message) {
                const assistantMessage: ChatMessage = {
                  id: greetingData.message.id,
                  role: 'assistant',
                  content: greetingData.message.content,
                  timestamp: greetingData.message.timestamp,
                  ica_rules_cited: greetingData.message.ica_rules_cited,
                };

                setSession(currentSession => {
                  if (!currentSession) return null;
                  
                  const updatedSession = {
                    ...currentSession,
                    messages: [...currentSession.messages, assistantMessage],
                    updated_at: new Date().toISOString(),
                  };

                  saveSessionToStorage(updatedSession);
                  return updatedSession;
                });
              }
            }
          } catch (err) {
            console.error('Failed to get initial greeting:', err);
          } finally {
            setIsLoading(false);
            greetingInProgressRef.current.delete(session.session_id);
          }
        }, 500);
      }
    }
  }, [session, currentProject, saveSessionToStorage]);

  /**
   * Close chat window
   */
  const closeChat = useCallback(() => {
    setIsOpen(false);
    setIsMaximized(false);
  }, []);

  /**
   * Toggle maximize state
   */
  const toggleMaximize = useCallback(() => {
    setIsMaximized(prev => !prev);
  }, []);

  /**
   * Clear current session
   */
  const clearSession = useCallback(() => {
    if (session) {
      clearSessionFromStorage(session.project_id);
    }
    setSession(null);
    setError(null);
  }, [session, clearSessionFromStorage]);

  /**
   * Load session when project changes
   */
  useEffect(() => {
    if (currentProject?.id) {
      const stored = loadSessionFromStorage(currentProject.id);
      if (stored) {
        setSession(stored);
      } else {
        setSession(null);
        // Clear all refs for new project
        greetingSentRef.current.clear();
        greetingInProgressRef.current.clear();
        initializingRef.current.clear();
      }
    } else {
      setSession(null);
    }
  }, [currentProject?.id, loadSessionFromStorage]);

  /**
   * Clear session when project changes
   */
  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (session && currentProject?.id && session.project_id !== currentProject.id) {
        clearSession();
      }
    };
  }, [currentProject?.id, session, clearSession]);

  const value: ChatContextValue = {
    session,
    isOpen,
    isMaximized,
    isLoading,
    error,
    openChat,
    closeChat,
    toggleMaximize,
    sendMessage,
    clearSession,
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}

/**
 * Hook to use Chat Context
 * 
 * @throws Error if used outside ChatProvider
 */
export function useChatContext(): ChatContextValue {
  const context = useContext(ChatContext);
  
  if (context === undefined) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  
  return context;
}

// Made with Bob