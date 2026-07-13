/**
 * Dashboard Layout Route
 * 
 * Layout wrapper for all dashboard pages.
 * Uses the DashboardLayout component with IBM Carbon styling.
 */

import { DashboardLayout } from '@/components/layout/DashboardLayout';

/**
 * Dashboard Layout Metadata
 */
export const metadata = {
  title: 'Dashboard - LegacyLens AI',
  description: 'Mainframe modernization analysis and recommendations powered by IBM ICA Agent',
};

/**
 * Dashboard Layout Component
 */
export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}

// Made with Bob