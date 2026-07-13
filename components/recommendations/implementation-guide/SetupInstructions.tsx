'use client';

import { useMemo, useState } from 'react';
import {
  Tile,
  ProgressIndicator,
  ProgressStep,
  CodeSnippet,
  Tag,
  Accordion,
  AccordionItem,
} from '@carbon/react';
import { SetupGuide } from '@/lib/types/implementation-guide';

interface SetupInstructionsProps {
  setup: SetupGuide;
}

export default function SetupInstructions({ setup }: SetupInstructionsProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const totalCommands = useMemo(
    () => setup.environment_setup.reduce((count, step) => count + step.commands.length, 0),
    [setup.environment_setup]
  );

  const currentSetupStep = setup.environment_setup[currentStep];

  return (
    <div className="setup-instructions">
      <Tile className="setup-section-tile setup-overview-tile">
        <div className="setup-section-heading">
          <div>
            <h3 className="setup-section-title">Implementation Setup</h3>
            <p className="setup-section-description">
              Use this setup checklist to prepare the runtime, tooling, configuration, and data services
              required before development and validation begin.
            </p>
          </div>
          <div className="setup-summary-grid">
            <div className="setup-summary-card">
              <span className="setup-summary-label">Prerequisites</span>
              <strong className="setup-summary-value">{setup.prerequisites.length}</strong>
            </div>
            <div className="setup-summary-card">
              <span className="setup-summary-label">Environment steps</span>
              <strong className="setup-summary-value">{setup.environment_setup.length}</strong>
            </div>
            <div className="setup-summary-card">
              <span className="setup-summary-label">Commands</span>
              <strong className="setup-summary-value">{totalCommands}</strong>
            </div>
            <div className="setup-summary-card">
              <span className="setup-summary-label">Config entries</span>
              <strong className="setup-summary-value">{setup.configuration.length}</strong>
            </div>
          </div>
        </div>
      </Tile>

      <Tile className="setup-section-tile">
        <div className="setup-section-heading">
          <div>
            <h3 className="setup-section-title">Prerequisites</h3>
            <p className="setup-section-description">
              Confirm access, platform dependencies, and delivery tooling before executing any setup step.
            </p>
          </div>
          <Tag type="cool-gray">Foundation checklist</Tag>
        </div>

        <ul className="setup-list">
          {setup.prerequisites.map((prereq, index) => (
            <li key={index} className="setup-list-item">
              <span className="setup-list-marker">{index + 1}</span>
              <span>{prereq}</span>
            </li>
          ))}
        </ul>
      </Tile>

      <Tile className="setup-section-tile">
        <div className="setup-section-heading">
          <div>
            <h3 className="setup-section-title">Environment Setup</h3>
            <p className="setup-section-description">
              Follow the steps in sequence to provision the implementation environment and establish a repeatable local workflow.
            </p>
          </div>
        </div>

        <div className="setup-progress-wrapper">
          <ProgressIndicator
            currentIndex={currentStep}
            onChange={(index) => setCurrentStep(index)}
            spaceEqually
          >
            {setup.environment_setup.map((step, index) => (
              <ProgressStep
                key={index}
                label={step.title}
                description={`Step ${step.step}`}
              />
            ))}
          </ProgressIndicator>
        </div>

        {currentSetupStep && (
          <div className="setup-step-panel">
            <div className="setup-step-header">
              <div className="setup-step-context">
                <p className="setup-step-eyebrow">
                  Environment setup step {currentStep + 1} of {setup.environment_setup.length}
                </p>
                <h4 className="setup-step-title">{currentSetupStep.title}</h4>
              </div>

              <div className="setup-step-summary">
                <span className="setup-step-summary-value">{currentSetupStep.commands.length}</span>
                <span className="setup-step-summary-label">
                  command{currentSetupStep.commands.length === 1 ? '' : 's'} in this step
                </span>
              </div>
            </div>

            <p className="setup-step-description">{currentSetupStep.description}</p>

            {currentSetupStep.commands.length > 0 && (
              <div className="setup-command-section">
                <div className="setup-command-section-header">
                  <h5 className="setup-subsection-title">Execution sequence</h5>
                  <p className="setup-subsection-description">
                    Complete each command in order, validate the result, and then continue with the next activity in this setup flow.
                  </p>
                </div>

                <div className="setup-command-list">
                  {currentSetupStep.commands.map((command, cmdIndex) => (
                    <div key={cmdIndex} className="setup-command-item">
                      <span className="setup-command-number">{cmdIndex + 1}</span>
                      <CodeSnippet
                        type={command.includes('\n') ? 'multi' : 'single'}
                        feedback="Copied to clipboard"
                        className="setup-command-snippet"
                        wrapText
                        hideCopyButton={false}
                        maxCollapsedNumberOfRows={999}
                        maxExpandedNumberOfRows={999}
                      >
                        {command}
                      </CodeSnippet>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Tile>

      {setup.database_setup && (
        <Tile className="setup-section-tile">
              <div className="setup-section-heading">
                <div>
                  <h3 className="setup-section-title">Database Setup</h3>
                  <p className="setup-section-description">
                    Initialize the data layer before service integration so schema, seed data, and local persistence are ready for downstream validation.
                  </p>
                </div>
                <Tag type="purple">Data layer</Tag>
              </div>

              <div className="setup-detail-card">
                <div className="setup-detail-card-header">
                  <p className="setup-detail-card-eyebrow">Provisioning flow</p>
                  <h4 className="setup-detail-card-title">Schema and storage initialization</h4>
                </div>

                <p className="setup-detail-card-description">
                  Use this script or command block as the baseline for local database preparation and environment bootstrapping.
                </p>

                <CodeSnippet
                  type="multi"
                  feedback="Copied to clipboard"
                  wrapText
                >
                  {setup.database_setup}
                </CodeSnippet>
              </div>
        </Tile>
      )}

      {setup.configuration.length > 0 && (
        <Tile className="setup-section-tile">
              <div className="setup-section-heading">
                <div>
                  <h3 className="setup-section-title">Configuration</h3>
                  <p className="setup-section-description">
                    Review and promote runtime settings into local environment files, secret stores, or deployment variables before executing the application.
                  </p>
                </div>
                <Tag type="teal">
                  {setup.configuration.filter((config) => config.required).length} required
                </Tag>
              </div>

              <div className="setup-config-summary">
                <div className="setup-config-summary-card">
                  <span className="setup-config-summary-value">{setup.configuration.length}</span>
                  <span className="setup-config-summary-label">total variables</span>
                </div>
                <div className="setup-config-summary-card">
                  <span className="setup-config-summary-value">
                    {setup.configuration.filter((config) => config.required).length}
                  </span>
                  <span className="setup-config-summary-label">required entries</span>
                </div>
              </div>

              <Accordion className="setup-config-accordion">
                {setup.configuration.map((config, index) => (
                  <AccordionItem
                    key={index}
                    title={
                      <div className="setup-config-title">
                        <code className="setup-config-key">
                          {config.key}
                        </code>
                        {config.required ? (
                          <Tag type="red" size="sm">Required</Tag>
                        ) : (
                          <Tag type="cool-gray" size="sm">Optional</Tag>
                        )}
                      </div>
                    }
                  >
                    <div className="setup-config-panel">
                      <p className="setup-config-description">
                        {config.description}
                      </p>
                      <CodeSnippet
                        type="single"
                        feedback="Copied to clipboard"
                      >
                        {config.key}={config.value}
                      </CodeSnippet>
                    </div>
                  </AccordionItem>
                ))}
              </Accordion>
        </Tile>
      )}
    </div>
  );
}

// Made with Bob