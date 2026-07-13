'use client';

/**
 * FileList Component
 *
 * Displays a detailed list of files in the project with:
 * - File path and type
 * - Lines of code
 * - Complexity score
 * - Sorting and filtering capabilities
 * - Detailed markdown documentation modal
 */

import { useState, useMemo, Fragment } from 'react';
import {
  DataTable,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  TableContainer,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
  TableExpandRow,
  TableExpandedRow,
  TableExpandHeader,
  Tag,
  SkeletonText,
  Pagination,
  Button,
} from '@carbon/react';
import { Document, Code, View } from '@carbon/icons-react';
import FileDetailsModal from './FileDetailsModal';

interface File {
  id: string;
  file_path: string;
  filename?: string;
  file_type: string;
  size_bytes?: number;
  file_size?: number;
  lines_of_code?: number;
  complexity_score?: number;
  description?: string;
}

interface FileListProps {
  files: File[];
  isLoading: boolean;
  projectId?: string;
}

export default function FileList({ files, isLoading, projectId }: FileListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toggleRow = (rowId: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(rowId)) {
        newSet.delete(rowId);
      } else {
        newSet.add(rowId);
      }
      return newSet;
    });
  };

  // Filter files based on search query
  const filteredFiles = useMemo(() => {
    if (!searchQuery) return files;
    const query = searchQuery.toLowerCase();
    return files.filter(file => 
      file.file_path.toLowerCase().includes(query) ||
      file.file_type.toLowerCase().includes(query)
    );
  }, [files, searchQuery]);

  // Paginate files
  const paginatedFiles = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredFiles.slice(start, end);
  }, [filteredFiles, page, pageSize]);

  // Get file type color
  const getFileTypeColor = (type: string): 'blue' | 'green' | 'purple' | 'magenta' | 'cyan' | 'teal' | 'gray' => {
    const typeUpper = type.toUpperCase();
    if (typeUpper === 'COBOL' || typeUpper === 'CBL') return 'blue';
    if (typeUpper === 'JCL') return 'green';
    if (typeUpper === 'COPYBOOK' || typeUpper === 'CPY') return 'purple';
    if (typeUpper === 'SAS') return 'magenta';
    if (typeUpper === 'DOCUMENT') return 'teal';
    if (typeUpper === 'DATA') return 'gray';
    return 'cyan';
  };

  // Get complexity color
  const getComplexityColor = (score: number): 'green' | 'purple' | 'magenta' | 'red' => {
    if (score < 10) return 'green';
    if (score < 20) return 'purple';
    if (score < 30) return 'magenta';
    return 'red';
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonText heading />
        {[1, 2, 3, 4, 5].map((i) => (
          <SkeletonText key={i} />
        ))}
      </div>
    );
  }

  const headers = [
    { key: 'file_path', header: 'File Path' },
    { key: 'file_type', header: 'Type' },
    { key: 'file_size', header: 'Size' },
    { key: 'lines_of_code', header: 'LOC' },
    { key: 'complexity_score', header: 'Complexity' },
    { key: 'actions', header: 'Actions' },
  ];

  const rows = paginatedFiles.map(file => ({
    id: file.id,
    file_path: file.file_path || file.filename || '',
    file_type: file.file_type,
    file_size: file.size_bytes || file.file_size || 0,
    lines_of_code: file.lines_of_code || 0,
    complexity_score: file.complexity_score || 0,
  }));

  return (
    <div className="space-y-4">
      <DataTable rows={rows} headers={headers}>
        {({
          rows,
          headers,
          getHeaderProps,
          getRowProps,
          getTableProps,
          getTableContainerProps,
        }) => (
          <TableContainer
            title="Project Files"
            description={`${filteredFiles.length} files found`}
            {...getTableContainerProps()}
          >
            <TableToolbar>
              <TableToolbarContent>
                <TableToolbarSearch
                  placeholder="Search files..."
                  onChange={(e: any) => setSearchQuery(e.target.value)}
                />
              </TableToolbarContent>
            </TableToolbar>
            <Table {...getTableProps()}>
              <TableHead>
                <TableRow>
                  <TableExpandHeader />
                  {headers.map((header) => {
                    const headerProps = getHeaderProps({ header });
                    const { key, ...restProps } = headerProps;
                    return (
                      <TableHeader key={key} {...restProps}>
                        {header.header}
                      </TableHeader>
                    );
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => {
                  const file = paginatedFiles.find(f => f.id === row.id);
                  if (!file) return null;

                  const isExpanded = expandedRows.has(row.id);
                  const rowProps = getRowProps({ row });
                  const { key, ...restRowProps } = rowProps;
                  
                  return (
                    <Fragment key={key}>
                      <TableExpandRow
                        {...restRowProps}
                        isExpanded={isExpanded}
                        onExpand={() => toggleRow(row.id)}
                        ariaLabel="Expand row"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Document size={16} />
                            <span className="font-mono text-sm">{file.file_path || file.filename}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Tag type={getFileTypeColor(file.file_type)} size="sm">
                            {file.file_type.toUpperCase()}
                          </Tag>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {formatFileSize(file.size_bytes || file.file_size || 0)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Code size={16} className="text-gray-500" />
                            <span className="font-semibold">
                              {(file.lines_of_code || 0).toLocaleString()}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {file.complexity_score ? (
                            <Tag type={getComplexityColor(file.complexity_score)} size="sm">
                              {file.complexity_score.toFixed(1)}
                            </Tag>
                          ) : (
                            <span className="text-sm text-gray-400">N/A</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {projectId &&
                           ['COBOL', 'JCL', 'SAS', 'COPYBOOK', 'PROC'].includes(file.file_type.toUpperCase()) &&
                           !file.file_path.toUpperCase().includes('/DATA/') && (
                            <Button
                              kind="ghost"
                              size="sm"
                              renderIcon={View}
                              onClick={() => {
                                setSelectedFile(file);
                                setIsModalOpen(true);
                              }}
                            >
                              View Details
                            </Button>
                          )}
                        </TableCell>
                      </TableExpandRow>
                      {isExpanded && (
                        <TableExpandedRow colSpan={headers.length + 1}>
                          <div className="p-4 bg-gray-50">
                            <h4 className="text-sm font-semibold text-gray-900 mb-2">
                              File Description
                            </h4>
                            {file.description ? (
                              <p className="text-sm text-gray-700 leading-relaxed">
                                {file.description}
                              </p>
                            ) : (
                              <p className="text-sm text-gray-500 italic">
                                {file.file_type.toUpperCase() === 'DATA' ||
                                 file.file_path.toUpperCase().includes('/DATA/') ? (
                                  'Data file - not analyzed (contains sample data only).'
                                ) : !['COBOL', 'JCL', 'SAS', 'COPYBOOK', 'PROC'].includes(file.file_type.toUpperCase()) ? (
                                  'Non-code file - not analyzed.'
                                ) : (
                                  'No description available. Run analysis to generate descriptions.'
                                )}
                              </p>
                            )}
                          </div>
                        </TableExpandedRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DataTable>

      {/* Pagination */}
      {filteredFiles.length > pageSize && (
        <Pagination
          page={page}
          pageSize={pageSize}
          pageSizes={[10, 20, 50, 100]}
          totalItems={filteredFiles.length}
          onChange={({ page, pageSize }) => {
            setPage(page);
            setPageSize(pageSize);
          }}
        />
      )}

      {/* File Details Modal */}
      {selectedFile && projectId && (
        <FileDetailsModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedFile(null);
          }}
          file={selectedFile}
          projectId={projectId}
        />
      )}
    </div>
  );
}

// Made with Bob