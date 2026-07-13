'use client';

import { useEffect, useState } from 'react';
import {
  Tile,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  CodeSnippet,
} from '@carbon/react';
import { Checkmark } from '@carbon/icons-react';
import { DeploymentGuide as DGuide } from '@/lib/types/implementation-guide';

interface DeploymentGuideProps {
  deployment: DGuide;
}

export default function DeploymentGuide({ deployment }: DeploymentGuideProps) {
  const [Highlighter, setHighlighter] = useState<any>(null);

  useEffect(() => {
    // Dynamically import syntax highlighter
    import('react-syntax-highlighter').then((module) => {
      setHighlighter(() => module.Prism);
    });
  }, []);

  return (
    <div className="implementation-section implementation-deployment">
      <Tile className="implementation-hero-tile">
        <div className="implementation-hero-grid">
          <div className="implementation-hero-copy">
            <p className="implementation-eyebrow">Release engineering</p>
            <h3 className="implementation-hero-title">Deployment assets and rollout guidance</h3>
            <p className="implementation-hero-description">
              Use these deployment patterns to package, release, orchestrate, and promote the modernized application across target runtime environments.
            </p>
          </div>

          <div className="implementation-summary-grid">
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Runtime assets</span>
              <strong className="implementation-summary-value">3</strong>
              <span className="implementation-summary-text">deployment configuration tracks</span>
            </div>
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Rollout steps</span>
              <strong className="implementation-summary-value">{deployment.deployment_steps.length}</strong>
              <span className="implementation-summary-text">operational tasks defined</span>
            </div>
          </div>
        </div>
      </Tile>

      <Tabs>
        <TabList aria-label="Deployment sections" contained>
          <Tab>Containerization</Tab>
          <Tab>Kubernetes</Tab>
          <Tab>CI/CD Pipeline</Tab>
          <Tab>Deployment Steps</Tab>
        </TabList>
        
        <TabPanels>
          <TabPanel>
            <Tile className="implementation-content-tile implementation-code-tile">
              <div className="implementation-card-copy implementation-card-copy-spaced">
                <p className="implementation-card-eyebrow">Packaging</p>
                <h3 className="implementation-card-title">
                  Containerization with Docker
                </h3>
                <p className="implementation-body-text">
                  Use this Dockerfile to package your application into a container image for consistent deployment across environments.
                </p>
              </div>
               
              {deployment.containerization && (
                <div className="implementation-code-shell">
                  {Highlighter ? (
                    <Highlighter
                      language="dockerfile"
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
                      {deployment.containerization}
                    </Highlighter>
                  ) : (
                    <pre className="implementation-code-fallback">
                      {deployment.containerization}
                    </pre>
                  )}
                </div>
              )}
            </Tile>
          </TabPanel>

          <TabPanel>
            <Tile className="implementation-content-tile implementation-code-tile">
              <div className="implementation-card-copy implementation-card-copy-spaced">
                <p className="implementation-card-eyebrow">Orchestration</p>
                <h3 className="implementation-card-title">
                  Kubernetes Configuration
                </h3>
                <p className="implementation-body-text">
                  Deploy and manage your containerized application using these Kubernetes manifests for namespace configuration, deployments, services, and networking policies.
                </p>
              </div>
               
              {deployment.kubernetes_config && (
                <div className="implementation-code-shell">
                  {Highlighter ? (
                    <Highlighter
                      language="yaml"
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
                      {deployment.kubernetes_config}
                    </Highlighter>
                  ) : (
                    <pre className="implementation-code-fallback">
                      {deployment.kubernetes_config}
                    </pre>
                  )}
                </div>
              )}
            </Tile>
          </TabPanel>

          <TabPanel>
            <Tile className="implementation-content-tile implementation-code-tile">
              <div className="implementation-card-copy implementation-card-copy-spaced">
                <p className="implementation-card-eyebrow">Automation</p>
                <h3 className="implementation-card-title">
                  CI/CD Pipeline Configuration
                </h3>
                <p className="implementation-body-text">
                  Automate your build, test, and deployment workflow using this CI/CD pipeline configuration for GitHub Actions or your preferred automation platform.
                </p>
              </div>
               
              {deployment.ci_cd_pipeline && (
                <div className="implementation-code-shell">
                  {Highlighter ? (
                    <Highlighter
                      language="yaml"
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
                      {deployment.ci_cd_pipeline}
                    </Highlighter>
                  ) : (
                    <pre className="implementation-code-fallback">
                      {deployment.ci_cd_pipeline}
                    </pre>
                  )}
                </div>
              )}
            </Tile>
          </TabPanel>

          <TabPanel>
            <Tile className="implementation-content-tile">
              <div className="implementation-card-copy implementation-card-copy-spaced">
                <p className="implementation-card-eyebrow">Operational rollout</p>
                <h3 className="implementation-card-title">
                  Deployment Steps
                </h3>
                <p className="implementation-body-text">
                  Follow these steps to deploy your application to production:
                </p>
              </div>
               
              {deployment.deployment_steps.length > 0 ? (
                <ol className="implementation-checklist">
                  {deployment.deployment_steps.map((step, index) => (
                    <li key={index} className="implementation-checklist-item">
                      <Checkmark size={20} className="implementation-checkmark" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="implementation-body-text implementation-body-text-muted">
                  Deployment steps will be defined based on your infrastructure.
                </p>
              )}
            </Tile>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </div>
  );
}

// Made with Bob