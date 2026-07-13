'use client';

import { useState } from 'react';
import { Tile, InlineNotification, Tabs, TabList, Tab, TabPanels, TabPanel } from '@carbon/react';
import MermaidDiagram from '@/components/ui/MermaidDiagram';
import { ArchitectureOverview } from '@/lib/types/implementation-guide';
import '@/styles/project-documentation-modal.css';

interface ArchitectureBlueprintProps {
  architecture: ArchitectureOverview;
}

export default function ArchitectureBlueprint({ architecture }: ArchitectureBlueprintProps) {
  const [selectedTab, setSelectedTab] = useState(0);
  
  const hasProposedArchitecture = !!architecture.proposed_diagram;

  return (
    <div className="architecture-blueprint">
      <Tile className="architecture-tile">
        <div className="architecture-header">
          <h3 className="architecture-title">
            Architecture Diagram
          </h3>
        </div>

        <Tabs selectedIndex={selectedTab} onChange={(e) => setSelectedTab(e.selectedIndex)}>
          <TabList aria-label="Architecture views">
            <Tab>Current System</Tab>
            {hasProposedArchitecture && <Tab>Proposed System</Tab>}
          </TabList>
          
          <TabPanels>
            {/* Current System Tab */}
            <TabPanel>
              {architecture.diagram ? (
                <div className="architecture-diagram-shell">
                  <MermaidDiagram>{String(architecture.diagram).replace(/\n$/, '')}</MermaidDiagram>
                </div>
              ) : (
                <InlineNotification
                  kind="error"
                  title="Diagram Error"
                  subtitle="No diagram data available"
                  lowContrast
                />
              )}

              <div className="architecture-description" style={{ marginTop: '2rem' }}>
                <p>{architecture.description}</p>
                <h4 style={{ marginTop: '1rem', fontSize: '1rem', fontWeight: 600 }}>Components</h4>
                <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                  {architecture.components.map((component, index) => (
                    <li key={index} style={{ padding: '0.5rem 0', borderBottom: '1px solid #e0e0e0' }}>
                      <span style={{ marginRight: '0.5rem', fontWeight: 600 }}>{index + 1}.</span>
                      <span>{component}</span>
                    </li>
                  ))}
                </ul>
                <h4 style={{ marginTop: '1rem', fontSize: '1rem', fontWeight: 600 }}>Integration Points</h4>
                <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                  {architecture.integration_points.map((point, index) => (
                    <li key={index} style={{ padding: '0.5rem 0', borderBottom: '1px solid #e0e0e0' }}>
                      <span style={{ marginRight: '0.5rem', fontWeight: 600 }}>{index + 1}.</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </TabPanel>
            
            {/* Proposed System Tab */}
            {hasProposedArchitecture && (
              <TabPanel>
                {architecture.proposed_diagram ? (
                  <div className="architecture-diagram-shell">
                    <MermaidDiagram>{String(architecture.proposed_diagram).replace(/\n$/, '')}</MermaidDiagram>
                  </div>
                ) : (
                  <InlineNotification
                    kind="error"
                    title="Diagram Error"
                    subtitle="No proposed diagram data available"
                    lowContrast
                  />
                )}

                <div className="architecture-description" style={{ marginTop: '2rem' }}>
                  <p>{architecture.proposed_description}</p>
                  <h4 style={{ marginTop: '1rem', fontSize: '1rem', fontWeight: 600 }}>Proposed Components</h4>
                  <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                    {(architecture.proposed_components || []).map((component, index) => (
                      <li key={index} style={{ padding: '0.5rem 0', borderBottom: '1px solid #e0e0e0' }}>
                        <span style={{ marginRight: '0.5rem', fontWeight: 600 }}>{index + 1}.</span>
                        <span>{component}</span>
                      </li>
                    ))}
                  </ul>
                  <h4 style={{ marginTop: '1rem', fontSize: '1rem', fontWeight: 600 }}>Integration Points</h4>
                  <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
                    {(architecture.proposed_integration_points || []).map((point, index) => (
                      <li key={index} style={{ padding: '0.5rem 0', borderBottom: '1px solid #e0e0e0' }}>
                        <span style={{ marginRight: '0.5rem', fontWeight: 600 }}>{index + 1}.</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </TabPanel>
            )}
          </TabPanels>
        </Tabs>
      </Tile>

      <Tile className="architecture-tile architecture-insight-tile">
        <div className="architecture-hero">
          <div className="architecture-hero-copy">
            <p className="architecture-eyebrow">Architecture narrative</p>
            <h4 className="architecture-hero-title">
              {selectedTab === 0 ? 'Current System Overview' : 'Target Modernization Blueprint'}
            </h4>
            <p className="architecture-description">
              {selectedTab === 0 
                ? architecture.description 
                : (architecture.proposed_description || architecture.description)}
            </p>
          </div>

          <div className="architecture-summary-grid">
            <div className="architecture-summary-card">
              <span className="architecture-summary-label">Components</span>
              <strong className="architecture-summary-value">
                {selectedTab === 0 
                  ? architecture.components.length 
                  : (architecture.proposed_components?.length || architecture.components.length)}
              </strong>
              <span className="architecture-summary-text">core solution building blocks</span>
            </div>
            <div className="architecture-summary-card">
              <span className="architecture-summary-label">Integrations</span>
              <strong className="architecture-summary-value">
                {selectedTab === 0 
                  ? architecture.integration_points.length 
                  : (architecture.proposed_integration_points?.length || architecture.integration_points.length)}
              </strong>
              <span className="architecture-summary-text">critical data exchange paths</span>
            </div>
          </div>
        </div>

        <div className="architecture-detail-grid">
          <section className="architecture-detail-card architecture-feature-card">
            <div className="architecture-card-header">
              <p className="architecture-card-eyebrow">Structure</p>
              <h5 className="architecture-detail-title">Component Landscape</h5>
            </div>
            <p className="architecture-detail-description">
              {selectedTab === 0 
                ? 'These components represent the current legacy system structure and define how responsibilities are currently distributed.'
                : 'These components represent the major building blocks in the target solution and define how responsibilities are distributed across the modernization architecture.'}
            </p>
            <ul className="architecture-list architecture-feature-list">
              {(selectedTab === 0 
                ? architecture.components 
                : (architecture.proposed_components || architecture.components)
              ).map((component, index) => (
                <li key={index} className="architecture-list-item architecture-feature-list-item">
                  <span className="architecture-list-bullet">{index + 1}</span>
                  <span>{component}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="architecture-detail-card architecture-feature-card">
            <div className="architecture-card-header">
              <p className="architecture-card-eyebrow">Connectivity</p>
              <h5 className="architecture-detail-title">Integration Flow</h5>
            </div>
            <p className="architecture-detail-description">
              {selectedTab === 0 
                ? 'These integration points highlight where the current system exchanges information and where modernization boundaries should be considered.'
                : 'These integration points highlight where services, data stores, or external interfaces exchange information and where orchestration boundaries should be validated during implementation.'}
            </p>
            <ul className="architecture-list architecture-feature-list">
              {(selectedTab === 0 
                ? architecture.integration_points 
                : (architecture.proposed_integration_points || architecture.integration_points)
              ).map((point, index) => (
                <li key={index} className="architecture-list-item architecture-feature-list-item">
                  <span className="architecture-list-bullet">{index + 1}</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="architecture-guidance-grid">
          <div className="architecture-guidance-card">
            <p className="architecture-card-eyebrow">Delivery guidance</p>
            <h5 className="architecture-detail-title">Implementation Focus</h5>
            <p className="architecture-detail-description">
              {selectedTab === 0 
                ? 'Understand the current system architecture to identify modernization opportunities and plan the transformation journey effectively.'
                : 'Prioritize the core processing path first, then layer in supporting integrations and non-functional concerns so the delivery team can validate the architecture incrementally.'}
            </p>
          </div>
          <div className="architecture-guidance-card">
            <p className="architecture-card-eyebrow">Architecture review</p>
            <h5 className="architecture-detail-title">Review Considerations</h5>
            <p className="architecture-detail-description">
              {selectedTab === 0 
                ? 'Review current service boundaries, dependency ownership, and data movement patterns to inform modernization decisions.'
                : 'Use this blueprint to review service boundaries, dependency ownership, operational controls, and data movement before finalizing implementation sequencing.'}
            </p>
          </div>
        </div>
      </Tile>
    </div>
  );
}

// Made with Bob