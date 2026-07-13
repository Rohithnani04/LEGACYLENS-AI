'use client';

/**
 * Sidebar Navigation Component
 * 
 * Provides main navigation for the dashboard using IBM Carbon SideNav.
 * Includes links to all major sections of the application.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SideNav,
  SideNavItems,
  SideNavLink,
  SideNavMenu,
  SideNavMenuItem,
} from '@carbon/react';
import {
  Dashboard,
  FolderOpen,
} from '@carbon/icons-react';

/**
 * Sidebar Props
 */
interface SidebarProps {
  projectId?: string;
  isExpanded?: boolean;
}

/**
 * Sidebar Component
 */
export function Sidebar({ projectId, isExpanded = true }: SidebarProps) {
  const pathname = usePathname();

  /**
   * Check if a path is active
   */
  const isActive = (path: string): boolean => {
    return pathname === path || pathname.startsWith(path + '/');
  };

  return (
    <SideNav
      aria-label="Side navigation"
      expanded={isExpanded}
      isFixedNav
      isPersistent={false}
      aria-expanded={isExpanded}
    >
      <SideNavItems>
        {/* Dashboard Home */}
        <SideNavLink
          renderIcon={Dashboard}
          href="/"
          as={Link}
          isActive={pathname === '/'}
        >
          Dashboard
        </SideNavLink>

        {/* Projects */}
        <SideNavLink
          renderIcon={FolderOpen}
          href="/projects"
          as={Link}
          isActive={isActive('/projects') && !projectId}
        >
          Projects
        </SideNavLink>

        {/* Project-specific navigation (only show if projectId exists) */}
        {projectId && (
          <SideNavMenu
            renderIcon={FolderOpen}
            title="Current Project"
            defaultExpanded={true}
          >
            <SideNavMenuItem
              href={`/projects/${projectId}/overview`}
              as={Link}
              isActive={isActive(`/projects/${projectId}/overview`)}
            >
              Overview
            </SideNavMenuItem>

            <SideNavMenuItem
              href={`/projects/${projectId}/analyze`}
              as={Link}
              isActive={isActive(`/projects/${projectId}/analyze`)}
            >
              Analyze
            </SideNavMenuItem>

            <SideNavMenuItem
              href={`/projects/${projectId}/graph`}
              as={Link}
              isActive={isActive(`/projects/${projectId}/graph`)}
            >
              Dependency Graph
            </SideNavMenuItem>

            <SideNavMenuItem
              href={`/projects/${projectId}/recommendations`}
              as={Link}
              isActive={isActive(`/projects/${projectId}/recommendations`)}
            >
              Recommendations
            </SideNavMenuItem>
          </SideNavMenu>
        )}
      </SideNavItems>
    </SideNav>
  );
}

// Made with Bob