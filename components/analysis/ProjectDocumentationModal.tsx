'use client';

import { useState, useEffect } from 'react';
import { Modal, Button, Tabs, TabList, Tab, TabPanels, TabPanel, Tag } from '@carbon/react';
import { Download, DocumentBlank } from '@carbon/icons-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import MermaidDiagram from '@/components/ui/MermaidDiagram';
import '@/styles/project-documentation-modal.css';

interface ProjectDocumentationModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
}

export default function ProjectDocumentationModal({
  isOpen,
  onClose,
  projectId,
  projectName,
}: ProjectDocumentationModalProps) {
  const [markdown, setMarkdown] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  // Fetch documentation when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchDocumentation();
    }
  }, [isOpen, projectId]);

  const fetchDocumentation = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/documentation`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch project documentation');
      }
      const data = await response.json();
      setMarkdown(data.documentation || 'No project documentation available.');
      setGeneratedAt(data.generated_at || null);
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
    a.download = `${projectName.replace(/\s+/g, '-')}-Documentation.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateString: string) => {
    const utcDateString = dateString.includes('Z') ? dateString : `${dateString}Z`;
    return new Date(utcDateString).toLocaleString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Modal
      open={isOpen}
      onRequestClose={onClose}
      modalHeading={`${projectName} - Project Documentation`}
      primaryButtonText="Download Documentation"
      secondaryButtonText="Close"
      onRequestSubmit={handleDownload}
      size="lg"
      className="project-documentation-modal"
      preventCloseOnClickOutside
    >
      <Tabs>
        <TabList aria-label="Project documentation tabs">
          <Tab>Documentation</Tab>
          <Tab>Raw Markdown</Tab>
        </TabList>
        <TabPanels>
          {/* Rendered Markdown Tab */}
          <TabPanel>
            {loading && (
              <div className="loading-message">
                <DocumentBlank size={32} />
                <p>Loading comprehensive project documentation...</p>
              </div>
            )}
            {error && (
              <div className="error-message">
                <p><strong>Error:</strong> {error}</p>
                <p>Please ensure the project has been analyzed and documentation has been generated.</p>
              </div>
            )}
            {!loading && !error && (
              <>
                {generatedAt && (
                  <div className="documentation-metadata">
                    <Tag type="blue" size="sm">
                      Generated: {formatDate(generatedAt)}
                    </Tag>
                    <Tag type="gray" size="sm">
                      {markdown.length.toLocaleString()} characters
                    </Tag>
                  </div>
                )}
                <div className="markdown-content project-docs">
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
              </>
            )}
          </TabPanel>

          {/* Raw Markdown Tab */}
          <TabPanel>
            {!loading && !error && (
              <pre className="raw-markdown">
                <code>{markdown}</code>
              </pre>
            )}
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Modal>
  );
}

// Made with Bob
