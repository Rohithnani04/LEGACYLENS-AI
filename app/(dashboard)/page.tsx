'use client';

/**
 * Dashboard Home Page
 *
 * Main dashboard landing page showing project overview and quick actions.
 */

import { Button, Tile } from '@carbon/react';
import { Add, FolderOpen, Upload } from '@carbon/icons-react';

/**
 * Dashboard Home Page Component
 */
export default function DashboardPage() {
  return (
    <div className="w-full relative z-10">
      <div className="mb-12">
        <h1 className="text-4xl font-light mb-4 text-gray-900">Welcome to LegacyLens AI</h1>
        <p className="text-lg text-gray-600">
          Analyze and modernize your mainframe applications with AI-powered insights
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Tile className="!p-8 relative">
          <div className="flex flex-col h-full">
            <div className="text-blue-600 mb-4">
              <Upload size={32} />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">Upload Project</h3>
            <p className="text-gray-600 mb-6 flex-grow">
              Upload a ZIP file containing your mainframe code for analysis
            </p>
            <div className="relative z-20">
              <Button
                kind="primary"
                renderIcon={Add}
                as="a"
                href="/create"
                className="cursor-pointer"
              >
                Create New Project
              </Button>
            </div>
          </div>
        </Tile>

        <Tile className="!p-8 relative">
          <div className="flex flex-col h-full">
            <div className="text-blue-600 mb-4">
              <FolderOpen size={32} />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">View Projects</h3>
            <p className="text-gray-600 mb-6 flex-grow">
              Browse and manage your existing projects
            </p>
            <div className="relative z-20">
              <Button
                kind="secondary"
                as="a"
                href="/projects"
                className="cursor-pointer"
              >
                View All Projects
              </Button>
            </div>
          </div>
        </Tile>
      </div>
    </div>
  );
}

// Made with Bob