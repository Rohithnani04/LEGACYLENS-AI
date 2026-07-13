'use client';

/**
 * AnalysisMetrics Component
 *
 * Displays key metrics from project analysis including:
 * - Total files, LOC, complexity
 * - File type breakdown
 */

import { Tile, SkeletonText } from '@carbon/react';
import {
  DocumentBlank,
  Code,
  ChartLineData
} from '@carbon/icons-react';

interface AnalysisMetricsProps {
  details: {
    project: {
      name: string;
      status: string;
      file_count?: number;
    };
    files: Array<{
      id: string;
      project_id: string;
      file_path: string;
      file_type: string;
      file_size: number;
      lines_of_code?: number;
      complexity_score?: number;
      uploaded_at: string;
    }>;
    analysis?: {
      total_files: number;
      total_loc: number;
    };
  } | null;
  isLoading: boolean;
}

export default function AnalysisMetrics({ details, isLoading }: AnalysisMetricsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <Tile key={i} className="p-4">
            <SkeletonText heading />
            <SkeletonText className="mt-2" />
          </Tile>
        ))}
      </div>
    );
  }

  if (!details) {
    return null;
  }

  // Calculate metrics
  const totalFiles = details.analysis?.total_files || details.files.length || 0;
  const totalLOC = details.analysis?.total_loc ||
    details.files.reduce((sum, f) => sum + (f.lines_of_code || 0), 0);
  const avgComplexity = details.files.length > 0
    ? details.files.reduce((sum, f) => sum + (f.complexity_score || 0), 0) / details.files.length
    : 0;

  // File type breakdown
  const fileTypes = details.files.reduce((acc, file) => {
    const type = file.file_type.toUpperCase();
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6" style={{ marginBottom: '2rem' }}>
      {/* Primary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" style={{ marginBottom: '2rem', marginTop: '2rem' }}>
        {/* Total Files */}
        <Tile className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 my-2">Total Files</p>
              <p className="text-3xl font-semibold">{totalFiles.toLocaleString()}</p>
            </div>
            <DocumentBlank size={24} className="text-blue-600" />
          </div>
        </Tile>

        {/* Lines of Code */}
        <Tile className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 my-2">Lines of Code</p>
              <p className="text-3xl font-semibold">{totalLOC.toLocaleString()}</p>
            </div>
            <Code size={24} className="text-purple-600" />
          </div>
        </Tile>

        {/* Avg Complexity */}
        <Tile className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 my-2">Avg Complexity</p>
              <p className="text-3xl font-semibold">{avgComplexity.toFixed(1)}</p>
            </div>
            <ChartLineData size={24} className="text-green-600" />
          </div>
        </Tile>
      </div>

      {/* File Type Breakdown */}
      <Tile className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <DocumentBlank size={20} />
          <h3 className="text-lg font-semibold">File Type Breakdown</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Object.entries(fileTypes).map(([type, count]) => (
            <div key={type} className="text-center">
              <p className="text-2xl font-semibold text-blue-600">{count}</p>
              <p className="text-sm text-gray-600">{type}</p>
            </div>
          ))}
        </div>
      </Tile>
    </div>
  );
}

// Made with Bob