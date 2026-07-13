'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Tile,
  Checkbox,
  Tag,
  Accordion,
  AccordionItem,
  InlineNotification,
} from '@carbon/react';
import { Checkmark, WarningAlt } from '@carbon/icons-react';
import { ICACompliance } from '@/lib/types/implementation-guide';

interface ComplianceChecklistProps {
  compliance: ICACompliance;
}

export default function ComplianceChecklist({ compliance }: ComplianceChecklistProps) {
  const params = useParams();
  const projectId = params?.id as string;
  
  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => {
    // Initialize from compliance data (loaded from database)
    const initial = new Set<string>();
    compliance.compliance_checklist.forEach(item => {
      if (item.completed) {
        initial.add(item.rule_id);
      }
    });
    return initial;
  });

  const handleCheckboxChange = async (ruleId: string, checked: boolean) => {
    // Optimistically update UI
    const newChecked = new Set(checkedItems);
    if (checked) {
      newChecked.add(ruleId);
    } else {
      newChecked.delete(ruleId);
    }
    setCheckedItems(newChecked);
    
    // Save to database via API
    try {
      const response = await fetch(`/api/projects/${projectId}/compliance`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId: ruleId,
          completed: checked,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update compliance status');
      }

      console.log(`✅ Compliance item ${ruleId} updated to ${checked ? 'completed' : 'incomplete'}`);
    } catch (error) {
      console.error('Failed to save compliance progress:', error);
      // Revert optimistic update on error
      const revertChecked = new Set(checkedItems);
      if (!checked) {
        revertChecked.add(ruleId);
      } else {
        revertChecked.delete(ruleId);
      }
      setCheckedItems(revertChecked);
      alert('Failed to save progress. Please try again.');
    }
  };

  const completionPercentage = compliance.compliance_checklist.length > 0
    ? Math.round((checkedItems.size / compliance.compliance_checklist.length) * 100)
    : 0;

  return (
    <div className="implementation-section implementation-compliance">
      <Tile className="implementation-hero-tile">
        <div className="implementation-hero-grid">
          <div className="implementation-hero-copy">
            <p className="implementation-eyebrow">Governance and controls</p>
            <h3 className="implementation-hero-title">ICA compliance checkpoints and validation readiness</h3>
            <p className="implementation-hero-description">
              Track the implementation against IBM Cloud Architecture expectations and use the checklist below to validate policy, control, and delivery alignment.
            </p>
          </div>

          <div className="implementation-summary-grid">
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Checklist items</span>
              <strong className="implementation-summary-value">{compliance.compliance_checklist.length}</strong>
              <span className="implementation-summary-text">governance controls tracked</span>
            </div>
            <div className="implementation-summary-card">
              <span className="implementation-summary-label">Progress</span>
              <strong className="implementation-summary-value">{completionPercentage}%</strong>
              <span className="implementation-summary-text">completion based on current review</span>
            </div>
          </div>
        </div>
      </Tile>

      <Tile className="implementation-content-tile">
        <div className="implementation-card-copy implementation-card-copy-spaced">
          <p className="implementation-card-eyebrow">Compliance progress</p>
          <h3 className="implementation-card-title">ICA Compliance Overview</h3>
          <p className="implementation-body-text">
            Ensure your implementation follows IBM Cloud Architecture (ICA) standards and best practices.
          </p>
        </div>

        <div className="implementation-progress-panel">
          <div className="implementation-progress-header">
            <span className="implementation-progress-label">Completion Progress</span>
            <span className={`implementation-progress-value ${completionPercentage === 100 ? 'is-complete' : ''}`}>
              {completionPercentage}%
            </span>
          </div>
          <div className="implementation-progress-track">
            <div
              className={`implementation-progress-bar ${completionPercentage === 100 ? 'is-complete' : ''}`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        {compliance.rules_applied.length > 0 && (
          <div className="implementation-callout implementation-callout-neutral">
            <p className="implementation-card-eyebrow">Applied rules</p>
            <h4 className="implementation-subtitle">IBM Cloud Architecture rules in scope</h4>
            <div className="implementation-tag-group">
              {compliance.rules_applied.map((rule, index) => (
                <Tag key={index} type="blue">
                  {rule}
                </Tag>
              ))}
            </div>
          </div>
        )}
      </Tile>

      {compliance.compliance_checklist.length > 0 ? (
        <Tile className="implementation-content-tile">
          <div className="implementation-card-copy implementation-card-copy-spaced">
            <p className="implementation-card-eyebrow">Control checklist</p>
            <h3 className="implementation-card-title">Compliance Checklist</h3>
            <p className="implementation-body-text">
              Use this checklist to confirm implementation evidence, validation approach, and control ownership for each compliance requirement.
            </p>
          </div>
          
          <Accordion className="implementation-compliance-accordion">
            {compliance.compliance_checklist.map((item, index) => {
              const isChecked = checkedItems.has(item.rule_id);
              
              return (
                <AccordionItem
                  key={index}
                  title={
                    <div className="implementation-compliance-title">
                      <Checkbox
                        id={`compliance-${item.rule_id}`}
                        labelText=""
                        checked={isChecked}
                        onChange={(e) => handleCheckboxChange(item.rule_id, e.target.checked)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="implementation-compliance-copy">
                        <div className="implementation-compliance-heading-row">
                          <strong className="implementation-compliance-name">{item.rule_name}</strong>
                          <Tag type="outline" size="sm">
                            {item.rule_id}
                          </Tag>
                        </div>
                      </div>
                      {isChecked ? (
                        <Checkmark size={20} className="implementation-compliance-icon is-complete" />
                      ) : (
                        <WarningAlt size={20} className="implementation-compliance-icon is-pending" />
                      )}
                    </div>
                  }
                >
                  <div className="implementation-compliance-panel">
                    <div className="implementation-detail-grid">
                      <div className="implementation-detail-card">
                        <p className="implementation-card-eyebrow">Requirement</p>
                        <h4 className="implementation-subtitle">Expected control outcome</h4>
                        <p className="implementation-body-text">{item.requirement}</p>
                      </div>

                      <div className="implementation-detail-card">
                        <p className="implementation-card-eyebrow">Implementation notes</p>
                        <h4 className="implementation-subtitle">Delivery interpretation</h4>
                        <p className="implementation-body-text">{item.implementation_notes}</p>
                      </div>
                    </div>

                    <div className="implementation-detail-card">
                      <p className="implementation-card-eyebrow">Validation method</p>
                      <h4 className="implementation-subtitle">Evidence and verification path</h4>
                      <p className="implementation-body-text">{item.validation_method}</p>
                    </div>
                  </div>
                </AccordionItem>
              );
            })}
          </Accordion>
        </Tile>
      ) : (
        <InlineNotification
          kind="info"
          title="No Compliance Checklist"
          subtitle="Compliance requirements will be defined based on ICA Context Studio rules."
          lowContrast
        />
      )}

      {compliance.validation_criteria.length > 0 && (
        <Tile className="implementation-content-tile">
          <div className="implementation-card-copy implementation-card-copy-spaced">
            <p className="implementation-card-eyebrow">Validation gates</p>
            <h3 className="implementation-card-title">Validation Criteria</h3>
            <p className="implementation-body-text">
              Use these criteria to validate successful implementation:
            </p>
          </div>
          <ul className="implementation-feature-list">
            {compliance.validation_criteria.map((criteria, index) => (
              <li key={index} className="implementation-feature-list-item">
                <span className="implementation-list-bullet">{index + 1}</span>
                <span>{criteria}</span>
              </li>
            ))}
          </ul>
        </Tile>
      )}
    </div>
  );
}

// Made with Bob