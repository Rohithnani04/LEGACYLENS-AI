/**
 * Chat Types for Floating AI Chat Bubble
 * Phase 6.3 Implementation
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  ica_rules_cited?: string[];
}

export interface ChatSession {
  id: string;
  project_id: string;
  session_id: string; // ICA Agent session_id
  messages: ChatMessage[];
  initialized: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatContextValue {
  session: ChatSession | null;
  isOpen: boolean;
  isMaximized: boolean;
  isLoading: boolean;
  error: string | null;
  openChat: () => void;
  closeChat: () => void;
  toggleMaximize: () => void;
  sendMessage: (message: string) => Promise<void>;
  clearSession: () => void;
}

export interface ChatInitRequest {
  project_id: string;
}

export interface ChatInitResponse {
  success: boolean;
  session?: {
    id: string;
    session_id: string;
    project_id: string;
    context_summary: string;
  };
  error?: string;
}

export interface ChatMessageRequest {
  session_id: string;
  project_id: string;
  message: string;
  is_maximized?: boolean;
}

export interface ChatMessageResponse {
  success: boolean;
  message?: {
    id: string;
    content: string;
    ica_rules_cited: string[];
    timestamp: string;
  };
  error?: string;
}

// Made with Bob
