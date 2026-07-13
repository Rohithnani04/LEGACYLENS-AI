'use client';

import { useEffect, useState } from 'react';
import {
  Tile,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  Tag,
  InlineNotification,
} from '@carbon/react';
import { TestingGuide as TGuide } from '@/lib/types/implementation-guide';

interface TestingGuideProps {
  testing: TGuide;
}

export default function TestingGuide({ testing }: TestingGuideProps) {
  const [Highlighter, setHighlighter] = useState<any>(null);

  useEffect(() => {
    // Dynamically import syntax highlighter
    import('react-syntax-highlighter').then((module) => {
      setHighlighter(() => module.Prism);
    });
  }, []);

  const testCategoryBreakdown = testing.test_examples.reduce(
    (counts, example) => {
      if (example.type === 'unit') counts.unit += 1;
      else if (example.type === 'integration') counts.integration += 1;
      else counts.other += 1;
      return counts;
    },
    { unit: 0, integration: 0, other: 0 }
  );

  const validationPrinciples = [
    'Prioritize deterministic tests for core business rules, calculations, and transformation logic.',
    'Use integration coverage to validate contracts across services, queues, databases, and file boundaries.',
    'Promote test data that mirrors production edge cases such as malformed records, retries, duplicate events, and partial failures.',
    'Treat automated validation as a release gate so every environment promotion is backed by repeatable evidence.',
  ];

  const releaseReadinessChecks = [
    'Critical business flows pass across happy path, edge case, and failure-recovery scenarios.',
    'External integrations are validated with representative payloads and expected error contracts.',
    'Regression suites protect high-risk modernization areas such as batch jobs, orchestration, and reconciliation.',
    'Observability hooks confirm that failures surface through logs, metrics, and alerting without manual diagnosis.',
  ];

  return (
    <div className="implementation-section implementation-testing">
      <Tile className="implementation-hero-tile">
        <div className="implementation-hero-grid">
          <div className="implementation-hero-copy">
            <p className="implementation-eyebrow">Quality engineering</p>
            <h3 className="implementation-hero-title">Testing strategies and validation examples</h3>
            <p className="implementation-hero-description">
              Review the unit and integration testing guidance below to align validation coverage with the target architecture and implementation milestones.
            </p>
          </div>

          <div className="implementation-summary-grid">
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Examples</span>
              <strong className="implementation-summary-value">{testing.test_examples.length}</strong>
              <span className="implementation-summary-text">reference test assets provided</span>
            </div>
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Coverage layers</span>
              <strong className="implementation-summary-value">2</strong>
              <span className="implementation-summary-text">strategy tracks documented</span>
            </div>
          </div>
        </div>
      </Tile>

      <div className="implementation-detail-grid">
        <Tile className="implementation-content-tile">
          <div className="implementation-card-copy">
            <p className="implementation-card-eyebrow">Unit validation</p>
            <h3 className="implementation-card-title">Unit Testing Strategy</h3>
            <p className="implementation-body-text">
              {testing.unit_testing || 'Unit testing strategy will be defined based on your technology stack.'}
            </p>
          </div>
        </Tile>

        <Tile className="implementation-content-tile">
          <div className="implementation-card-copy">
            <p className="implementation-card-eyebrow">Integration validation</p>
            <h3 className="implementation-card-title">Integration Testing Strategy</h3>
            <p className="implementation-body-text">
              {testing.integration_testing || 'Integration testing strategy will be defined based on your architecture.'}
            </p>
          </div>
        </Tile>
      </div>

      <Tile className="implementation-content-tile">
        <div className="implementation-card-header">
          <div className="implementation-card-copy">
            <p className="implementation-card-eyebrow">Validation framework</p>
            <h3 className="implementation-card-title">Testing operating model</h3>
            <p className="implementation-body-text">
              Organize validation as a layered quality system: fast checks for business logic, integration flows for cross-system confidence, and curated examples for regression and release readiness.
            </p>
          </div>
        </div>

        <div className="implementation-detail-grid">
          <div className="implementation-detail-card">
            <div className="implementation-card-copy implementation-testing-card-copy">
              <div className="implementation-testing-card-header">
                <p className="implementation-card-eyebrow">Validation model</p>
                <h4 className="implementation-card-title">Testing Principles</h4>
                <p className="implementation-body-text implementation-testing-intro">
                  These principles keep the team focused on deterministic validation, realistic edge cases, and stable release quality as the modernization effort expands.
                </p>
              </div>
              <ul className="implementation-feature-list implementation-testing-feature-list">
                {validationPrinciples.map((principle, index) => (
                  <li key={index} className="implementation-feature-list-item">
                    <span className="implementation-list-bullet">{index + 1}</span>
                    <span>{principle}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="implementation-detail-card">
            <div className="implementation-card-copy implementation-testing-card-copy">
              <div className="implementation-testing-card-header">
                <p className="implementation-card-eyebrow">Release confidence</p>
                <h4 className="implementation-card-title">Readiness Checks</h4>
                <p className="implementation-body-text implementation-testing-intro">
                  Use these checks as the final decision layer before promoting builds across environments or validating milestone completion with stakeholders.
                </p>
              </div>
              <ul className="implementation-feature-list implementation-testing-feature-list">
                {releaseReadinessChecks.map((check, index) => (
                  <li key={index} className="implementation-feature-list-item">
                    <span className="implementation-list-bullet">{index + 1}</span>
                    <span>{check}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Tile>

      <Tile className="implementation-content-tile">
        <div className="implementation-card-header">
          <div className="implementation-card-copy">
            <p className="implementation-card-eyebrow">Coverage snapshot</p>
            <h3 className="implementation-card-title">Recommended validation distribution</h3>
            <p className="implementation-body-text">
              Balance fast feedback from unit tests with broader end-to-end confidence from integration and scenario-based checks. This summary turns the current asset mix into a more readable quality dashboard.
            </p>
          </div>
        </div>

        <div className="implementation-detail-grid">
          <div className="implementation-detail-card">
            <div className="implementation-card-copy">
              <p className="implementation-card-eyebrow">Current mix</p>
              <h4 className="implementation-card-title">Asset breakdown</h4>
            </div>
            <div className="implementation-summary-grid">
              <div className="implementation-summary-card">
                <span className="implementation-summary-label">Unit assets</span>
                <strong className="implementation-summary-value">{testCategoryBreakdown.unit}</strong>
                <span className="implementation-summary-text">focused validation of isolated logic and rules</span>
              </div>
              <div className="implementation-summary-card">
                <span className="implementation-summary-label">Integration assets</span>
                <strong className="implementation-summary-value">{testCategoryBreakdown.integration}</strong>
                <span className="implementation-summary-text">cross-service and infrastructure verification</span>
              </div>
            </div>
          </div>

          <div className="implementation-detail-card">
            <div className="implementation-card-copy">
              <p className="implementation-card-eyebrow">How to use it</p>
              <h4 className="implementation-card-title">Execution guidance</h4>
              <ul className="implementation-feature-list">
                <li className="implementation-feature-list-item">
                  <span className="implementation-list-bullet">A</span>
                  <span>Run unit suites on every code change to protect core services, validations, and transformation rules.</span>
                </li>
                <li className="implementation-feature-list-item">
                  <span className="implementation-list-bullet">B</span>
                  <span>Trigger integration suites for milestone branches, environment promotions, and interface contract changes.</span>
                </li>
                <li className="implementation-feature-list-item">
                  <span className="implementation-list-bullet">C</span>
                  <span>Use the example library as the baseline for regression packs, onboarding, and CI quality gates.</span>
                </li>
              </ul>
            </div>

            {testCategoryBreakdown.other > 0 && (
              <div className="implementation-callout implementation-callout-neutral">
                <p className="implementation-card-eyebrow">Additional coverage</p>
                <p className="implementation-body-text">
                  {testCategoryBreakdown.other} supplementary example{testCategoryBreakdown.other > 1 ? 's are' : ' is'} available for broader system validation, exploratory checks, or scenario-based quality reviews.
                </p>
              </div>
            )}
          </div>
        </div>
      </Tile>

      {testing.test_examples.length > 0 ? (
        <Tile className="implementation-content-tile">
          <div className="implementation-card-copy implementation-card-copy-spaced">
            <p className="implementation-card-eyebrow">Reference assets</p>
            <h3 className="implementation-card-title">Test Examples</h3>
            <p className="implementation-body-text">
              Use these examples as starting points for automated quality gates, local validation workflows, and release-readiness checks.
            </p>
          </div>
          
          <Tabs>
            <TabList aria-label="Test examples" contained>
              {testing.test_examples.map((example, index) => (
                <Tab key={index}>
                  <div className="implementation-tab-label">
                    <span>{example.name}</span>
                    <Tag type={
                      example.type === 'unit' ? 'green' :
                      example.type === 'integration' ? 'blue' :
                      'purple'
                    } size="sm">
                      {example.type.toUpperCase()}
                    </Tag>
                  </div>
                </Tab>
              ))}
            </TabList>
            
            <TabPanels>
              {testing.test_examples.map((example, index) => (
                <TabPanel key={index}>
                  <div className="implementation-example-panel">
                    <p className="implementation-body-text">
                      {example.description}
                    </p>
                    
                    <div className="implementation-code-shell">
                      {Highlighter ? (
                        <Highlighter
                          language={example.language}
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
                          {example.code}
                        </Highlighter>
                      ) : (
                        <pre className="implementation-code-fallback">
                          {example.code}
                        </pre>
                      )}
                    </div>
                  </div>
                </TabPanel>
              ))}
            </TabPanels>
          </Tabs>
        </Tile>
      ) : (
        <InlineNotification
          kind="info"
          title="No Test Examples"
          subtitle="Test examples will be generated based on your implementation."
          lowContrast
        />
      )}
    </div>
  );
}

// Made with Bob