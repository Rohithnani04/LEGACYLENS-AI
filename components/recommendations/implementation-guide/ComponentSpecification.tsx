'use client';

import { useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Tag,
  CodeSnippet,
  Tile,
  InlineNotification,
} from '@carbon/react';
import { ComponentSpec } from '@/lib/types/implementation-guide';

interface ComponentSpecificationProps {
  specifications: ComponentSpec[];
}

export default function ComponentSpecification({ specifications }: ComponentSpecificationProps) {
  if (specifications.length === 0) {
    return (
      <div style={{ padding: '1.5rem 0' }}>
        <InlineNotification
          kind="info"
          title="No Component Specifications"
          subtitle="Component specifications will be generated based on your modernization strategy."
          lowContrast
        />
      </div>
    );
  }

  return (
    <div className="component-specifications">
      <Tile className="component-spec-hero">
        <div className="component-spec-hero-copy">
          <p className="component-spec-eyebrow">Component blueprint</p>
          <h3 className="component-spec-hero-title">Application building blocks and implementation contracts</h3>
          <p className="component-spec-hero-description">
            Review each component definition to understand responsibilities, technology choices, dependencies, interfaces, and delivery sequencing before implementation starts.
          </p>
        </div>

        <div className="component-spec-summary-grid">
          <div className="component-spec-summary-card">
            <span className="component-spec-summary-label">Components</span>
            <strong className="component-spec-summary-value">{specifications.length}</strong>
            <span className="component-spec-summary-text">solution modules defined</span>
          </div>
          <div className="component-spec-summary-card">
            <span className="component-spec-summary-label">Implementation scope</span>
            <strong className="component-spec-summary-value">
              {specifications.reduce((count, spec) => count + spec.implementation_steps.length, 0)}
            </strong>
            <span className="component-spec-summary-text">total implementation steps</span>
          </div>
        </div>
      </Tile>

      <Tile className="component-spec-section-tile">
        <Accordion>
          {specifications.map((spec, index) => (
            <AccordionItem
              key={index}
              className="component-spec-accordion-item"
              title={
                <div className="component-spec-accordion-title">
                  <strong className="component-spec-accordion-name">{spec.name}</strong>
                  <div className="component-spec-accordion-tags">
                    {spec.technology_stack
                      .filter(tech => tech && !tech.toLowerCase().startsWith('n/a'))
                      .slice(0, 3)
                      .map((tech, techIndex) => (
                        <Tag key={techIndex} type="blue" size="sm">
                          {tech}
                        </Tag>
                      ))}
                  </div>
                </div>
              }
            >
              <div className="component-spec-panel">
                <div className="component-spec-detail-grid">
                  <div className="component-spec-detail-card">
                    <p className="component-spec-card-eyebrow">Overview</p>
                    <h4 className="component-spec-card-title">Description</h4>
                    <p className="component-spec-body-text">
                      {spec.description}
                    </p>
                  </div>

                  <div className="component-spec-detail-card">
                    <p className="component-spec-card-eyebrow">Delivery</p>
                    <h4 className="component-spec-card-title">Implementation Steps</h4>
                    <ol className="component-spec-list component-spec-ordered-list">
                      {spec.implementation_steps.map((step, stepIndex) => (
                        <li key={stepIndex}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="component-spec-detail-grid">
                  <div className="component-spec-detail-card">
                    <p className="component-spec-card-eyebrow">Responsibilities</p>
                    <h4 className="component-spec-card-title">Key behaviors</h4>
                    <ul className="component-spec-list">
                      {spec.responsibilities.map((responsibility, rIndex) => (
                        <li key={rIndex}>{responsibility}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="component-spec-detail-card">
                    <p className="component-spec-card-eyebrow">Technology</p>
                    <h4 className="component-spec-card-title">Technology Stack</h4>
                    <div className="component-spec-tag-group">
                      {spec.technology_stack
                        .filter(tech => tech && !tech.toLowerCase().startsWith('n/a'))
                        .map((tech, techIndex) => (
                          <Tag key={techIndex} type="purple">
                            {tech}
                          </Tag>
                        ))}
                    </div>
                  </div>
                </div>

                {(() => {
                  const validDeps = spec.dependencies.filter(dep =>
                    dep &&
                    dep.trim() !== '' &&
                    !dep.toLowerCase().startsWith('n/a') &&
                    !dep.toLowerCase().includes('n/a')
                  );
                  return validDeps.length > 0 && (
                    <div className="component-spec-inline-card">
                      <p className="component-spec-card-eyebrow">Dependencies</p>
                      <h4 className="component-spec-card-title">Connected services and assets</h4>
                      <div className="component-spec-tag-group">
                        {validDeps.map((dep, depIndex) => (
                          <Tag key={depIndex} type="gray">
                            {dep}
                          </Tag>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {(spec.api_specification || spec.data_model) && (
                  <div className="component-spec-detail-grid">
                    {spec.api_specification && (
                      <div className="component-spec-detail-card">
                        <p className="component-spec-card-eyebrow">Interface contract</p>
                        <h4 className="component-spec-card-title">API Specification (OpenAPI)</h4>
                        <CodeSnippet
                          type="multi"
                          feedback="Copied to clipboard"
                          wrapText
                        >
                          {spec.api_specification}
                        </CodeSnippet>
                      </div>
                    )}

                    {spec.data_model && (
                      <div className="component-spec-detail-card">
                        <p className="component-spec-card-eyebrow">Persistence</p>
                        <h4 className="component-spec-card-title">Data Model</h4>
                        <CodeSnippet
                          type="multi"
                          feedback="Copied to clipboard"
                          wrapText
                        >
                          {spec.data_model}
                        </CodeSnippet>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </AccordionItem>
          ))}
        </Accordion>
      </Tile>
    </div>
  );
}

// Made with Bob