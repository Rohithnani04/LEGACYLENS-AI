'use client';

/**
 * Dashboard Layout Component
 *
 * Main layout wrapper for the dashboard pages.
 * Includes header, sidebar, and content area with IBM Carbon styling.
 * Phase 6.3: Added ChatProvider and FloatingChatBubble
 */

import React, { useState, ReactNode } from 'react';
import { Content } from '@carbon/react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { ProjectProvider } from '@/lib/context/ProjectContext';
import { ChatProvider } from '@/lib/context/ChatContext';
import FloatingChatBubble from '@/components/chat/FloatingChatBubble';

/**
 * Dashboard Layout Props
 */
interface DashboardLayoutProps {
  children: ReactNode;
  projectId?: string;
}

/**
 * Dashboard Layout Component
 */
export function DashboardLayout({ children, projectId }: DashboardLayoutProps) {
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  const handleMenuClick = () => {
    setIsSidebarExpanded(!isSidebarExpanded);
  };

  return (
    <ProjectProvider>
      <ChatProvider>
        <div className="cds--white" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Header onMenuClick={handleMenuClick} />
          
          <Sidebar
            projectId={projectId}
            isExpanded={isSidebarExpanded}
          />
          
          <Content
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              marginLeft: isSidebarExpanded ? '12rem' : '0',
              paddingBottom: '32px',
              transition: 'margin-left 0.3s ease'
            }}
          >
            <div style={{ flex: 1, padding: '2rem', maxWidth: '100%' }}>
              {children}
            </div>
          </Content>
          
          <Footer />
          
          {/* Floating Chat Bubble - Phase 6.3 */}
          <FloatingChatBubble />
        </div>
      </ChatProvider>
    </ProjectProvider>
  );
}

// Made with Bob