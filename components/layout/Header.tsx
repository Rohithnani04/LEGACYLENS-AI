'use client';

/**
 * Header Component
 * 
 * Top header bar with breadcrumb navigation using IBM Carbon components.
 * Displays current location in the application hierarchy.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Header as CarbonHeader,
  HeaderContainer,
  HeaderName,
  HeaderNavigation,
  HeaderMenuButton,
  HeaderGlobalBar,
  HeaderGlobalAction,
  SkipToContent,
} from '@carbon/react';
import { Notification, UserAvatar } from '@carbon/icons-react';
import { useCurrentProject } from '@/lib/context/ProjectContext';

/**
 * Header Props
 */
interface HeaderProps {
  onMenuClick?: () => void;
}

/**
 * Generate breadcrumb items from pathname
 */
function useBreadcrumbs() {
  const pathname = usePathname();
  const currentProject = useCurrentProject();

  // Don't show breadcrumbs on home page
  if (pathname === '/') {
    return [];
  }

  const segments = pathname.split('/').filter(Boolean);
  const breadcrumbs: Array<{ label: string; href: string }> = [];

  let currentPath = '';
  segments.forEach((segment, index) => {
    currentPath += `/${segment}`;

    // Skip dynamic route segments (like project IDs)
    if (segment.match(/^[0-9a-f-]{36}$/i)) {
      if (currentProject) {
        breadcrumbs.push({
          label: currentProject.name,
          href: currentPath,
        });
      }
      return;
    }

    // Format segment label
    let label = segment
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    breadcrumbs.push({
      label,
      href: currentPath,
    });
  });

  return breadcrumbs;
}

/**
 * Header Component
 */
export function Header({ onMenuClick }: HeaderProps) {
  const breadcrumbs = useBreadcrumbs();

  return (
    <HeaderContainer
      render={({ isSideNavExpanded, onClickSideNavExpand }) => (
        <CarbonHeader aria-label="LegacyLens AI">
          <SkipToContent />
          
          <HeaderMenuButton
            aria-label={isSideNavExpanded ? 'Close menu' : 'Open menu'}
            onClick={onMenuClick || onClickSideNavExpand}
            isActive={isSideNavExpanded}
          />

          <HeaderName href="/" prefix="IBM">
            LegacyLens AI
          </HeaderName>

          <HeaderNavigation aria-label="Breadcrumb navigation">
            {breadcrumbs.map((crumb, index) => (
              <span key={crumb.href} className="breadcrumb-item">
                {index > 0 && <span className="breadcrumb-separator">/</span>}
                {index === breadcrumbs.length - 1 ? (
                  <span className="breadcrumb-current">{crumb.label}</span>
                ) : (
                  <Link href={crumb.href} className="breadcrumb-link">
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </HeaderNavigation>

          <HeaderGlobalBar>
            <HeaderGlobalAction
              aria-label="Notifications"
              tooltipAlignment="end"
            >
              <Notification size={20} />
            </HeaderGlobalAction>
            <HeaderGlobalAction
              aria-label="User Profile"
              tooltipAlignment="end"
            >
              <UserAvatar size={20} />
            </HeaderGlobalAction>
          </HeaderGlobalBar>
        </CarbonHeader>
      )}
    />
  );
}

// Made with Bob