'use client';

import { useState } from 'react';
import {
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  Tile,
} from '@carbon/react';
import { ImplementationGuide as IGuide } from '@/lib/types/implementation-guide';
import ArchitectureBlueprint from './ArchitectureBlueprint';
import ComponentSpecification from './ComponentSpecification';
import SetupInstructions from './SetupInstructions';
import CodeTemplates from './CodeTemplates';
import TestingGuide from './TestingGuide';
import DeploymentGuide from './DeploymentGuide';
import ComplianceChecklist from './ComplianceChecklist';

interface ImplementationGuideProps {
  guide: IGuide;
}

export default function ImplementationGuide({ guide }: ImplementationGuideProps) {
  const [selectedTab, setSelectedTab] = useState(0);

  return (
    <div className="implementation-guide" style={{ padding: '1.5rem 0' }}>
      <Tile style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <h2 style={{ marginBottom: '0.5rem', fontSize: '1.5rem', fontWeight: 600 }}>
          Implementation Guide
        </h2>
        <p style={{ color: '#525252', lineHeight: '1.6' }}>
          Comprehensive guide with architecture blueprints, component specifications, 
          code templates, and deployment instructions to implement your modernization strategy.
        </p>
      </Tile>

      <Tabs selectedIndex={selectedTab} onChange={(e) => setSelectedTab(e.selectedIndex)}>
        <TabList aria-label="Implementation guide sections" contained>
          <Tab>Architecture</Tab>
          <Tab>Components ({guide.component_specifications.length})</Tab>
          <Tab>Setup</Tab>
          <Tab>Code Templates ({guide.code_templates.length})</Tab>
          <Tab>Testing</Tab>
          <Tab>Deployment</Tab>
          <Tab>Compliance ({guide.ica_compliance.compliance_checklist.length})</Tab>
        </TabList>
        
        <TabPanels>
          <TabPanel>
            <ArchitectureBlueprint architecture={guide.architecture} />
          </TabPanel>
          
          <TabPanel>
            <ComponentSpecification specifications={guide.component_specifications} />
          </TabPanel>
          
          <TabPanel>
            <SetupInstructions setup={guide.setup} />
          </TabPanel>
          
          <TabPanel>
            <CodeTemplates templates={guide.code_templates} />
          </TabPanel>
          
          <TabPanel>
            <TestingGuide testing={guide.testing} />
          </TabPanel>
          
          <TabPanel>
            <DeploymentGuide deployment={guide.deployment} />
          </TabPanel>
          
          <TabPanel>
            <ComplianceChecklist compliance={guide.ica_compliance} />
          </TabPanel>
        </TabPanels>
      </Tabs>
    </div>
  );
}

// Made with Bob