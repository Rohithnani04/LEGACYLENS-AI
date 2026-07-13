'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Tabs, TabList, Tab, TabPanels, TabPanel } from '@carbon/react';
import { Download } from '@carbon/icons-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import MermaidDiagram from '@/components/ui/MermaidDiagram';
import '@/styles/file-details-modal.css';

interface FileDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: {
    id: string;
    filename?: string;
    file_type: string;
    file_path: string;
    size_bytes?: number;
    file_size?: number;
    lines_of_code?: number;
    complexity_score?: number;
  };
  projectId: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

export default function FileDetailsModal({
  isOpen,
  onClose,
  file,
  projectId,
}: FileDetailsModalProps) {
  const [markdown, setMarkdown] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch markdown when modal opens
  useEffect(() => {
    if (isOpen && file) {
      fetchMarkdown();
    }
  }, [isOpen, file]);

  const fetchMarkdown = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/projects/${projectId}/files/${file.id}/markdown`
      );
      if (!response.ok) throw new Error('Failed to fetch markdown');
      const data = await response.json();
      setMarkdown(data.markdown || 'No detailed documentation available.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const fileName = file.filename || file.file_path.split('/').pop() || 'file';
    a.download = `${fileName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const displayName = file.filename || file.file_path.split('/').pop() || 'Unknown File';

  return (
    <Modal
      open={isOpen}
      onRequestClose={onClose}
      modalHeading={`${displayName} - Detailed Documentation`}
      primaryButtonText="Download Markdown"
      secondaryButtonText="Close"
      onRequestSubmit={handleDownload}
      size="lg"
      className="file-details-modal"
    >
      <Tabs>
        <TabList aria-label="File details tabs">
          <Tab>Documentation</Tab>
          <Tab>Metadata</Tab>
          <Tab>Raw Markdown</Tab>
        </TabList>
        <TabPanels>
          {/* Rendered Markdown Tab */}
          <TabPanel>
            {loading && <div className="loading-message">Loading documentation...</div>}
            {error && <div className="error-message">{error}</div>}
            {!loading && !error && (
              <div className="markdown-content">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ node, inline, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';
                      
                      // Render Mermaid diagrams
                      if (language === 'mermaid' && !inline) {
                        return <MermaidDiagram>{String(children).replace(/\n$/, '')}</MermaidDiagram>;
                      }
                      
                      // Render code blocks with syntax highlighting
                      if (!inline && match) {
                        return (
                          <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={language}
                            PreTag="div"
                            {...props}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        );
                      }
                      
                      // Render inline code
                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {markdown}
                </ReactMarkdown>
              </div>
            )}
          </TabPanel>

          {/* Metadata Tab */}
          <TabPanel>
            <div className="file-metadata">
              <h4>File Information</h4>
              <dl>
                <dt>File Name:</dt>
                <dd>{displayName}</dd>
                <dt>Type:</dt>
                <dd>{file.file_type}</dd>
                <dt>Path:</dt>
                <dd>{file.file_path}</dd>
                <dt>Size:</dt>
                <dd>{formatFileSize(file.size_bytes || file.file_size || 0)}</dd>
                <dt>Lines of Code:</dt>
                <dd>{file.lines_of_code?.toLocaleString() || 'N/A'}</dd>
                <dt>Complexity Score:</dt>
                <dd>{file.complexity_score?.toFixed(1) || 'N/A'}</dd>
              </dl>
            </div>
          </TabPanel>

          {/* Raw Markdown Tab */}
          <TabPanel>
            <pre className="raw-markdown">
              <code>{markdown}</code>
            </pre>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Modal>
  );
}

// Made with Bob
