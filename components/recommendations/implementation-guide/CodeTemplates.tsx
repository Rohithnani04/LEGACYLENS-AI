'use client';

import { useState, useEffect } from 'react';
import {
  Tile,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  Button,
  InlineNotification,
} from '@carbon/react';
import { Copy, Download } from '@carbon/icons-react';
import { CodeTemplate } from '@/lib/types/implementation-guide';

interface CodeTemplatesProps {
  templates: CodeTemplate[];
}

export default function CodeTemplates({ templates }: CodeTemplatesProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [Highlighter, setHighlighter] = useState<any>(null);

  useEffect(() => {
    // Dynamically import syntax highlighter to avoid SSR issues
    import('react-syntax-highlighter').then((module) => {
      setHighlighter(() => module.Prism);
    });
  }, []);

  if (templates.length === 0) {
    return (
      <div style={{ padding: '1.5rem 0' }}>
        <InlineNotification
          kind="info"
          title="No Code Templates"
          subtitle="Code templates will be generated based on your target technology stack."
          lowContrast
        />
      </div>
    );
  }

  const handleCopy = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleDownload = (template: CodeTemplate) => {
    const extension = getFileExtension(template.language);
    const blob = new Blob([template.code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${template.name.toLowerCase().replace(/\s+/g, '-')}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getFileExtension = (language: string): string => {
    const extensions: Record<string, string> = {
      java: 'java',
      python: 'py',
      javascript: 'js',
      typescript: 'ts',
      yaml: 'yml',
      json: 'json',
      sql: 'sql',
      dockerfile: 'Dockerfile',
    };
    return extensions[language.toLowerCase()] || 'txt';
  };

  return (
    <div className="implementation-section implementation-templates">
      <Tile className="implementation-hero-tile">
        <div className="implementation-hero-grid">
          <div className="implementation-hero-copy">
            <p className="implementation-eyebrow">Reusable assets</p>
            <h3 className="implementation-hero-title">Code templates aligned to the target implementation stack</h3>
            <p className="implementation-hero-description">
              Use these templates as implementation accelerators for services, configuration, automation, and delivery scaffolding across your modernization program.
            </p>
          </div>

          <div className="implementation-summary-grid">
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Templates</span>
              <strong className="implementation-summary-value">{templates.length}</strong>
              <span className="implementation-summary-text">implementation assets available</span>
            </div>
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Languages</span>
              <strong className="implementation-summary-value">{new Set(templates.map((template) => template.language.toLowerCase())).size}</strong>
              <span className="implementation-summary-text">technology formats represented</span>
            </div>
          </div>
        </div>
      </Tile>

      <Tabs>
        <TabList aria-label="Code template languages" contained>
          {templates.map((template, index) => (
            <Tab key={index}>
              {template.language.toUpperCase()} - {template.name}
            </Tab>
          ))}
        </TabList>
        
        <TabPanels>
          {templates.map((template, index) => (
            <TabPanel key={index}>
              <Tile className="implementation-content-tile implementation-code-tile">
                <div className="implementation-card-header">
                  <div className="implementation-card-copy">
                    <p className="implementation-card-eyebrow">Template asset</p>
                    <h3 className="implementation-card-title">
                      {template.name}
                    </h3>
                    <p className="implementation-body-text">
                      {template.description}
                    </p>
                  </div>
                  <div className="implementation-card-actions">
                    <Button
                      kind="ghost"
                      size="sm"
                      renderIcon={Copy}
                      onClick={() => handleCopy(template.code, index)}
                    >
                      {copiedIndex === index ? 'Copied!' : 'Copy'}
                    </Button>
                    <Button
                      kind="ghost"
                      size="sm"
                      renderIcon={Download}
                      onClick={() => handleDownload(template)}
                    >
                      Download
                    </Button>
                  </div>
                </div>

                <div className="implementation-code-shell">
                  {Highlighter ? (
                    <Highlighter
                      language={template.language}
                      style={{
                        fontSize: '0.875rem',
                        fontFamily: 'IBM Plex Mono, monospace',
                      }}
                      customStyle={{
                        margin: 0,
                        padding: 0,
                        background: 'transparent',
                      }}
                    >
                      {template.code}
                    </Highlighter>
                  ) : (
                    <pre className="implementation-code-fallback">
                      {template.code}
                    </pre>
                  )}
                </div>

                {template.usage_notes && (
                  <div className="implementation-callout implementation-callout-info">
                    <p className="implementation-card-eyebrow">Usage guidance</p>
                    <h4 className="implementation-subtitle">How to apply this template</h4>
                    <p className="implementation-body-text implementation-body-text-strong">
                      {template.usage_notes}
                    </p>
                  </div>
                )}
              </Tile>
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </div>
  );
}

// Made with Bob