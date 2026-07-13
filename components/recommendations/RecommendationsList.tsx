'use client';

import { useState, useEffect } from 'react';
import {
  Tile,
  SkeletonText,
  InlineNotification,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  Tag,
  StructuredListWrapper,
  StructuredListHead,
  StructuredListRow,
  StructuredListCell,
  StructuredListBody,
  Accordion,
  AccordionItem,
} from '@carbon/react';
import {
  Checkmark,
  WarningAlt,
  Information,
  ArrowRight,
  CloudApp,
  Code,
  DataBase,
} from '@carbon/icons-react';
import ImplementationGuide from './implementation-guide/ImplementationGuide';
import { ImplementationGuide as IGuide } from '@/lib/types/implementation-guide';

interface ComponentRecommendation {
  name: string;
  current_technology: string;
  recommended_technology: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  effort: 'small' | 'medium' | 'large';
  rationale: string;
  ica_rules: string[];
}

interface MigrationPhase {
  phase: number;
  name: string;
  duration: string;
  components: string[];
  description: string;
}

interface TargetArchitecture {
  style: string;
  technologies: string[];
  deployment: string;
  rationale?: string;
}

interface RecommendationsData {
  strategy: string;
  strategy_rationale: string;
  components: ComponentRecommendation[];
  roadmap: MigrationPhase[];
  target_architecture: TargetArchitecture;
  implementation_guide?: IGuide | null;
}

interface RecommendationsListProps {
  projectId: string;
}

export default function RecommendationsList({ projectId }: RecommendationsListProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationsData | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);

  useEffect(() => {
    fetchRecommendations();
  }, [projectId]);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/projects/${projectId}/recommendations`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch recommendations');
      }

      setRecommendations({
        strategy: data.strategy,
        strategy_rationale: data.strategy_rationale,
        components: data.components || [],
        roadmap: data.roadmap || [],
        target_architecture: data.target_architecture,
        implementation_guide: data.implementation_guide || null,
      });
    } catch (err: any) {
      console.error('Error fetching recommendations:', err);
      setError(err.message || 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'red';
      case 'high':
        return 'magenta';
      case 'medium':
        return 'blue';
      case 'low':
        return 'gray';
      default:
        return 'gray';
    }
  };

  const getEffortColor = (effort: string) => {
    switch (effort) {
      case 'large':
        return 'red';
      case 'medium':
        return 'purple';
      case 'small':
        return 'green';
      default:
        return 'gray';
    }
  };

  const getStrategyIcon = (strategy: string) => {
    switch (strategy.toLowerCase()) {
      case 'refactoring':
        return <Code size={24} />;
      case 'replatforming':
        return <CloudApp size={24} />;
      case 'rebuilding':
        return <DataBase size={24} />;
      default:
        return <Information size={24} />;
    }
  };

  if (loading) {
    return (
      <div className="recommendations-loading">
        <Tile style={{ marginBottom: '1rem' }}>
          <SkeletonText heading width="40%" />
          <SkeletonText paragraph lineCount={3} />
        </Tile>
        <Tile style={{ marginBottom: '1rem' }}>
          <SkeletonText heading width="60%" />
          <SkeletonText paragraph lineCount={5} />
        </Tile>
      </div>
    );
  }

  if (error) {
    return (
      <InlineNotification
        kind="error"
        title="Error Loading Recommendations"
        subtitle={error}
        lowContrast
      />
    );
  }

  if (!recommendations) {
    return (
      <InlineNotification
        kind="info"
        title="No Recommendations Available"
        subtitle="Recommendations will be generated during project analysis."
        lowContrast
      />
    );
  }

  return (
    <div className="recommendations-list">
      {/* Strategy Overview */}
      <Tile style={{ marginBottom: '2rem', padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ marginRight: '1rem' }}>
            {getStrategyIcon(recommendations.strategy)}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 600 }}>
              Recommended Strategy: {recommendations.strategy}
            </h2>
          </div>
        </div>
        <p style={{ fontSize: '1rem', lineHeight: '1.6', color: '#525252' }}>
          {recommendations.strategy_rationale}
        </p>
      </Tile>

      {/* Tabs for different sections */}
      <Tabs>
        <TabList aria-label="Recommendations sections" contained>
          <Tab>Components ({recommendations.components.length})</Tab>
          <Tab>Migration Roadmap ({recommendations.roadmap.length} phases)</Tab>
          <Tab>Target Architecture</Tab>
          <Tab>Implementation Guide</Tab>
        </TabList>
        <TabPanels>
          {/* Components Tab */}
          <TabPanel>
            <div style={{ padding: '1.5rem 0' }}>
              {recommendations.components.length === 0 ? (
                <InlineNotification
                  kind="info"
                  title="No Component Recommendations"
                  subtitle="Component-level recommendations will be added as analysis progresses."
                  lowContrast
                />
              ) : (
                <StructuredListWrapper>
                  <StructuredListHead>
                    <StructuredListRow head>
                      <StructuredListCell head>Component</StructuredListCell>
                      <StructuredListCell head>Current → Recommended</StructuredListCell>
                      <StructuredListCell head>Priority</StructuredListCell>
                      <StructuredListCell head>Effort</StructuredListCell>
                      <StructuredListCell head>Rationale</StructuredListCell>
                    </StructuredListRow>
                  </StructuredListHead>
                  <StructuredListBody>
                    {recommendations.components.map((component, index) => (
                      <StructuredListRow key={index}>
                        <StructuredListCell>
                          <strong>{component.name}</strong>
                        </StructuredListCell>
                        <StructuredListCell>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>{component.current_technology}</span>
                            <ArrowRight size={16} />
                            <span style={{ fontWeight: 600 }}>
                              {component.recommended_technology}
                            </span>
                          </div>
                        </StructuredListCell>
                        <StructuredListCell>
                          <Tag type={getPriorityColor(component.priority)}>
                            {component.priority.toUpperCase()}
                          </Tag>
                        </StructuredListCell>
                        <StructuredListCell>
                          <Tag type={getEffortColor(component.effort)}>
                            {component.effort.toUpperCase()}
                          </Tag>
                        </StructuredListCell>
                        <StructuredListCell>
                          <p style={{
                            margin: 0,
                            fontSize: '0.875rem',
                            maxWidth: '400px',
                            wordWrap: 'break-word',
                            overflowWrap: 'break-word',
                            lineHeight: '1.5'
                          }}>
                            {component.rationale}
                          </p>
                        </StructuredListCell>
                      </StructuredListRow>
                    ))}
                  </StructuredListBody>
                </StructuredListWrapper>
              )}
            </div>
          </TabPanel>

          {/* Roadmap Tab */}
          <TabPanel>
            <div style={{ padding: '1.5rem 0' }}>
              {recommendations.roadmap.length === 0 ? (
                <InlineNotification
                  kind="info"
                  title="No Migration Roadmap"
                  subtitle="A migration roadmap will be generated based on component analysis."
                  lowContrast
                />
              ) : (
                <Accordion>
                  {recommendations.roadmap.map((phase) => (
                    <AccordionItem
                      key={phase.phase}
                      title={
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <Tag type="blue">Phase {phase.phase}</Tag>
                          <strong>{phase.name}</strong>
                          <span style={{ color: '#525252' }}>({phase.duration})</span>
                        </div>
                      }
                    >
                      <div style={{ padding: '1rem' }}>
                        <p style={{ marginBottom: '1rem', lineHeight: '1.6' }}>
                          {phase.description}
                        </p>
                        {phase.components.length > 0 && (
                          <div>
                            <h4 style={{ marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                              Components in this phase:
                            </h4>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              {phase.components.map((component, index) => (
                                <Tag key={index} type="green">
                                  <Checkmark size={16} style={{ marginRight: '0.25rem' }} />
                                  {component}
                                </Tag>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </div>
          </TabPanel>

          {/* Target Architecture Tab */}
          <TabPanel>
            <div style={{ padding: '1.5rem 0' }}>
              <Tile style={{ padding: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>
                  Target Architecture
                </h3>
                
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem', color: '#525252' }}>
                    Architecture Style
                  </h4>
                  <Tag type="blue" size="lg">
                    {recommendations.target_architecture.style}
                  </Tag>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem', color: '#525252' }}>
                    Recommended Technologies
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {recommendations.target_architecture.technologies.map((tech, index) => (
                      <Tag key={index} type="purple">
                        {tech}
                      </Tag>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem', color: '#525252' }}>
                    Deployment Strategy
                  </h4>
                  <Tag type="green" size="lg">
                    {recommendations.target_architecture.deployment}
                  </Tag>
                </div>

                {recommendations.target_architecture.rationale && (
                  <div>
                    <h4 style={{ marginBottom: '0.5rem', fontSize: '1rem', color: '#525252' }}>
                      Rationale
                    </h4>
                    <p style={{ lineHeight: '1.6', color: '#525252' }}>
                      {recommendations.target_architecture.rationale}
                    </p>
                  </div>
                )}
              </Tile>
            </div>
          </TabPanel>

          {/* Implementation Guide Tab */}
          <TabPanel>
            {guideLoading ? (
              <div style={{ padding: '1.5rem 0' }}>
                <Tile style={{ marginBottom: '1rem' }}>
                  <SkeletonText heading width="40%" />
                  <SkeletonText paragraph lineCount={3} />
                </Tile>
              </div>
            ) : recommendations.implementation_guide ? (
              <ImplementationGuide guide={recommendations.implementation_guide} />
            ) : (
              <div style={{ padding: '1.5rem 0' }}>
                <InlineNotification
                  kind="info"
                  title="Generating Implementation Guide"
                  subtitle="The implementation guide is being generated. This may take a moment..."
                  lowContrast
                />
              </div>
            )}
          </TabPanel>
        </TabPanels>
      </Tabs>
    </div>
  );
}

// Made with Bob