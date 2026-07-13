/**
 * ICA Recommendations Service
 *
 * Generates modernization recommendations using ICA Agent.
 * Supports using a separate agent for recommendations or the same agent as analysis.
 *
 * Configuration:
 * - ICA_RECOMMENDATIONS_AGENT_URL: Optional separate agent URL for recommendations
 * - ICA_RECOMMENDATIONS_AGENT_KEY: Optional separate API key for recommendations
 * - Falls back to ICA_AGENT_API_URL and ICA_AGENT_API_KEY if not set
 */

import { ICAAgentClient } from './ica-agent';
import { ICAAgentConfig } from '@/lib/types/ica-agent';
import { ImplementationGuide } from '@/lib/types/implementation-guide';
import { logICARequest, logICAResponse, logParsingResult } from '../utils/ica-logger';

/**
 * File information for recommendations
 */
interface FileInfo {
  filename: string;
  type: string;
  content: string;
  linesOfCode?: number;
  complexity?: number;
}

/**
 * Component recommendation
 */
export interface ComponentRecommendation {
  name: string;
  current_technology: string;
  recommended_technology: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  effort: 'small' | 'medium' | 'large';
  rationale: string;
  ica_rules: string[];
}

/**
 * Migration phase
 */
export interface MigrationPhase {
  phase: number;
  name: string;
  duration: string;
  components: string[];
  description: string;
}

/**
 * Target architecture
 */
export interface TargetArchitecture {
  style: string;
  technologies: string[];
  deployment: string;
  rationale?: string;
}

/**
 * Recommendations response
 */
export interface RecommendationsResponse {
  strategy: 'Refactoring' | 'Replatforming' | 'Rebuilding';
  strategy_rationale: string;
  components: ComponentRecommendation[];
  roadmap: MigrationPhase[];
  target_architecture: TargetArchitecture;
}

/**
 * Get or create ICA Agent client for recommendations
 */
function getRecommendationsAgent(): ICAAgentClient {
  // Check if separate recommendations agent is configured
  const recommendationsUrl = process.env.ICA_RECOMMENDATIONS_AGENT_URL;
  const recommendationsKey = process.env.ICA_RECOMMENDATIONS_AGENT_KEY;

  if (recommendationsUrl && recommendationsKey) {
    console.log('🎯 [Recommendations] Using separate recommendations agent');
    const config: ICAAgentConfig = {
      apiUrl: recommendationsUrl,
      apiKey: recommendationsKey,
      timeout: 300000, // 5 minutes
      maxRetries: 3,
    };
    return new ICAAgentClient(config);
  }

  // Fall back to analysis agent
  console.log('🎯 [Recommendations] Using analysis agent for recommendations');
  const config: ICAAgentConfig = {
    apiUrl: process.env.ICA_AGENT_API_URL || '',
    apiKey: process.env.ICA_AGENT_API_KEY || '',
    timeout: 300000,
    maxRetries: 3,
  };
  return new ICAAgentClient(config);
}

/**
 * Generate modernization recommendations for a codebase
 * @param projectId - The project ID
 * @param files - Array of files to analyze
 * @param sessionId - Optional session ID for maintaining conversation context
 * @returns Recommendations response with session ID for reuse
 */
export async function generateRecommendations(
  projectId: string,
  files: FileInfo[],
  sessionId?: string
): Promise<RecommendationsResponse & { sessionId: string }> {
  console.log('🎯 [Recommendations] Starting recommendations generation...');
  
  // Generate or reuse session ID
  const crypto = require('crypto');
  const currentSessionId = sessionId || crypto.randomUUID();
  console.log(`🔑 [Recommendations] Session ID: ${currentSessionId}${sessionId ? ' (reused)' : ' (new)'}`);
  console.log(`📊 [Recommendations] Project: ${projectId}, Files: ${files.length}`);

  // Get the appropriate ICA Agent client
  const agentClient = getRecommendationsAgent();

  // Calculate project statistics
  const fileTypeCounts = files.reduce((acc, file) => {
    acc[file.type] = (acc[file.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalLOC = files.reduce((sum, file) => sum + (file.linesOfCode || 0), 0);
  
  const filesSummary = Object.entries(fileTypeCounts)
    .map(([type, count]) => `${count} ${type}`)
    .join(', ');

  // Build comprehensive codebase context
  const codebaseContext = files.map((file, index) => {
    return `
=== FILE ${index + 1}: ${file.filename} ===
Type: ${file.type}
Lines of Code: ${file.linesOfCode || 'N/A'}
Complexity: ${file.complexity || 'N/A'}

${file.content}
`;
  }).join('\n\n');

  // Create recommendations prompt
  const recommendationsPrompt = `You are a mainframe modernization expert. Analyze this legacy codebase and provide a comprehensive modernization strategy.

PROJECT OVERVIEW:
- Total Files: ${files.length}
- File Types: ${filesSummary}
- Total Lines of Code: ${totalLOC}

COMPLETE CODEBASE:
${codebaseContext}

Please provide a detailed modernization recommendation in the following JSON format:

{
  "strategy": "Refactoring|Replatforming|Rebuilding",
  "strategy_rationale": "Explain why this strategy is recommended based on code complexity, business requirements, and risk factors",
  "components": [
    {
      "name": "Component name (e.g., Customer Management, Transaction Processing)",
      "current_technology": "Current tech stack (e.g., COBOL/CICS, JCL)",
      "recommended_technology": "Target tech stack (e.g., Java/Spring Boot, Python/FastAPI)",
      "priority": "critical|high|medium|low",
      "effort": "small|medium|large",
      "rationale": "Why this component should be modernized and why this technology",
      "ica_rules": ["List of relevant ICA Context Studio rules applied"]
    }
  ],
  "roadmap": [
    {
      "phase": 1,
      "name": "Phase name (e.g., Foundation, Core Migration)",
      "duration": "Estimated duration (e.g., 3-6 months)",
      "components": ["List of component names to migrate in this phase"],
      "description": "What will be accomplished in this phase"
    }
  ],
  "target_architecture": {
    "style": "Architecture style (e.g., Microservices, Monolithic, Event-Driven)",
    "technologies": ["List of recommended technologies"],
    "deployment": "Deployment strategy (e.g., Kubernetes, Cloud Native, Hybrid)",
    "rationale": "Why this architecture is suitable"
  }
}

IMPORTANT: Respond ONLY with valid JSON. Do not include any markdown formatting, code blocks, or explanatory text outside the JSON structure.`;

  console.log('📤 [Recommendations] Sending request to ICA Agent...');

try {
  // Log request
  logICARequest('recommendations', projectId, {
    message: recommendationsPrompt.substring(0, 500) + '...',
    sessionId: currentSessionId,
  });

  // Call ICA Agent with recommendations prompt and session ID
  const response = await agentClient.analyzeCode({
      projectId,
      files: [{
        filename: 'MODERNIZATION_ANALYSIS',
        type: 'RECOMMENDATIONS',
        content: recommendationsPrompt,
      }],
      sessionId: currentSessionId, // Pass session ID for context continuity
    });

    console.log('✅ [Recommendations] Received response from ICA Agent');
    console.log('📊 [Recommendations] Response type:', typeof response);

    // Log response
    logICAResponse('recommendations', projectId, response);

    // Extract text from response
    let responseText = '';
    if (typeof response === 'string') {
      responseText = response;
    } else if (response && typeof response === 'object') {
      // Handle structured response
      responseText = JSON.stringify(response);
    }

    console.log('📝 [Recommendations] Response text length:', responseText.length);
    console.log('📝 [Recommendations] Response preview:', responseText.substring(0, 200));

    // Parse JSON from response
    const recommendations = parseRecommendationsResponse(responseText);
    
    // Log parsing result
    logParsingResult('recommendations', projectId, recommendations, true);
    
    console.log('🎉 [Recommendations] Successfully parsed recommendations');
    console.log('📊 [Recommendations] Strategy:', recommendations.strategy);
    console.log('📊 [Recommendations] Components:', recommendations.components.length);
    console.log('📊 [Recommendations] Roadmap phases:', recommendations.roadmap.length);

    // Return recommendations with session ID for reuse
    return {
      ...recommendations,
      sessionId: currentSessionId,
    };

  } catch (error: any) {
    console.error('❌ [Recommendations] Error generating recommendations:', error);
    
    // Log error
    logParsingResult('recommendations', projectId, {}, false, error);
    
    // Return default recommendations on error with session ID
    return {
      ...getDefaultRecommendations(files),
      sessionId: currentSessionId,
    };
  }
}

/**
 * Parse recommendations response from ICA Agent
 */
function parseRecommendationsResponse(responseText: string): RecommendationsResponse {
  console.log('🔍 [Recommendations] Parsing response...');

  try {
    // Try to find JSON in the response
    let jsonText = responseText.trim();

    // Remove markdown code blocks if present
    jsonText = jsonText.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    // Try to extract JSON object
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }

    console.log('📝 [Recommendations] Extracted JSON length:', jsonText.length);

    const parsed = JSON.parse(jsonText);

    // Validate required fields
    if (!parsed.strategy || !parsed.strategy_rationale) {
      throw new Error('Missing required fields: strategy or strategy_rationale');
    }

    // Ensure arrays exist
    parsed.components = Array.isArray(parsed.components) ? parsed.components : [];
    parsed.roadmap = Array.isArray(parsed.roadmap) ? parsed.roadmap : [];

    // Validate target_architecture
    if (!parsed.target_architecture || typeof parsed.target_architecture !== 'object') {
      parsed.target_architecture = {
        style: 'Microservices',
        technologies: ['Java', 'Spring Boot', 'PostgreSQL'],
        deployment: 'Kubernetes',
      };
    }

    console.log('✅ [Recommendations] Successfully parsed and validated JSON');
    return parsed as RecommendationsResponse;

  } catch (error: any) {
    console.error('❌ [Recommendations] JSON parsing error:', error.message);
    console.error('❌ [Recommendations] Response text:', responseText.substring(0, 500));

    // Try to extract recommendations from natural language response
    return extractRecommendationsFromText(responseText);
  }
}

/**
 * Extract recommendations from natural language response
 */
function extractRecommendationsFromText(text: string): RecommendationsResponse {
  console.log('🔍 [Recommendations] Attempting to extract from natural language...');

  // Determine strategy from keywords
  let strategy: 'Refactoring' | 'Replatforming' | 'Rebuilding' = 'Replatforming';
  if (text.toLowerCase().includes('refactor')) {
    strategy = 'Refactoring';
  } else if (text.toLowerCase().includes('rebuild') || text.toLowerCase().includes('rewrite')) {
    strategy = 'Rebuilding';
  }

  return {
    strategy,
    strategy_rationale: text.substring(0, 500) + '...',
    components: [],
    roadmap: [],
    target_architecture: {
      style: 'Microservices',
      technologies: ['Java', 'Spring Boot', 'PostgreSQL'],
      deployment: 'Kubernetes',
    },
  };
}

/**
 * Get default recommendations when ICA Agent fails
 */
function getDefaultRecommendations(files: FileInfo[]): RecommendationsResponse {
  console.log('⚠️ [Recommendations] Using default recommendations');

  const hasCobol = files.some(f => f.type === 'COBOL');
  const hasJCL = files.some(f => f.type === 'JCL');
  const totalLOC = files.reduce((sum, f) => sum + (f.linesOfCode || 0), 0);

  // Determine strategy based on codebase size
  let strategy: 'Refactoring' | 'Replatforming' | 'Rebuilding' = 'Replatforming';
  if (totalLOC < 10000) {
    strategy = 'Rebuilding';
  } else if (totalLOC > 50000) {
    strategy = 'Refactoring';
  }

  return {
    strategy,
    strategy_rationale: `Based on analysis of ${files.length} files with ${totalLOC} lines of code, ${strategy.toLowerCase()} is recommended as the optimal modernization approach. This strategy balances risk, cost, and business value while ensuring a smooth transition from legacy systems.`,
    components: [
      {
        name: 'Core Business Logic',
        current_technology: hasCobol ? 'COBOL/CICS' : 'Legacy Mainframe',
        recommended_technology: 'Java/Spring Boot',
        priority: 'high',
        effort: 'large',
        rationale: 'Core business logic requires modernization to improve maintainability and enable cloud deployment.',
        ica_rules: ['modernization-patterns', 'cloud-native-architecture'],
      },
      {
        name: 'Batch Processing',
        current_technology: hasJCL ? 'JCL' : 'Legacy Batch',
        recommended_technology: 'Apache Spark/Airflow',
        priority: 'medium',
        effort: 'medium',
        rationale: 'Batch jobs can be modernized to cloud-native orchestration platforms for better scalability.',
        ica_rules: ['batch-modernization', 'data-pipeline-patterns'],
      },
    ],
    roadmap: [
      {
        phase: 1,
        name: 'Foundation & Assessment',
        duration: '2-3 months',
        components: ['Infrastructure Setup', 'Team Training'],
        description: 'Establish cloud infrastructure, set up CI/CD pipelines, and train team on modern technologies.',
      },
      {
        phase: 2,
        name: 'Core Migration',
        duration: '6-9 months',
        components: ['Core Business Logic', 'Data Migration'],
        description: 'Migrate core business logic and establish data synchronization between legacy and modern systems.',
      },
      {
        phase: 3,
        name: 'Batch & Integration',
        duration: '3-6 months',
        components: ['Batch Processing', 'API Integration'],
        description: 'Modernize batch processing and integrate with external systems via APIs.',
      },
    ],
    target_architecture: {
      style: 'Microservices',
      technologies: ['Java', 'Spring Boot', 'PostgreSQL', 'Kafka', 'Kubernetes'],
      deployment: 'Cloud Native (Kubernetes)',
      rationale: 'Microservices architecture provides scalability, maintainability, and enables independent deployment of components.',
    },
  };
}
/**
 * Generate implementation guide for modernization recommendations
 *
 * NOTE: ICA Agent is designed for code analysis, not content generation.
 * When we send a prompt as file content, the agent analyzes the prompt itself
 * rather than following it as instructions. Therefore, we use a comprehensive
 * default guide that's tailored to the project's recommendations.
 */
export async function generateImplementationGuide(
  projectId: string,
  recommendations: RecommendationsResponse & { sessionId?: string }
): Promise<ImplementationGuide> {
  console.log('📋 [Implementation Guide] Generating implementation guide...');
  console.log(`📊 [Implementation Guide] Project: ${projectId}`);
  console.log(`📊 [Implementation Guide] Strategy: ${recommendations.strategy}`);
  console.log(`📊 [Implementation Guide] Components: ${recommendations.components.length}`);
  
  // Reuse session ID from recommendations for context continuity
  const sessionId = recommendations.sessionId;
  if (sessionId) {
    console.log(`🔑 [Implementation Guide] Reusing session ID: ${sessionId}`);
  }
  
  try {
    // Call ICA Agent to generate dynamic implementation guide
    console.log('🤖 [Implementation Guide] Calling ICA Agent for dynamic guide generation...');
    
    const agent = getRecommendationsAgent();
    
    // Build detailed prompt for implementation guide
    const componentsList = recommendations.components
      .map(c => `- ${c.name}: ${c.current_technology} → ${c.recommended_technology}`)
      .join('\n');
    
    const technologiesStr = recommendations.target_architecture.technologies.join(', ');
    
    const prompt = `Generate a comprehensive implementation guide for this modernization project:

**Strategy**: ${recommendations.strategy}
**Target Architecture**: ${recommendations.target_architecture.style}
**Technologies**: ${technologiesStr}
**Deployment**: ${recommendations.target_architecture.deployment}

**Components to Modernize**:
${componentsList}

IMPORTANT: Return ONLY the raw JSON object without any markdown formatting, code blocks, or backticks. Do not wrap the response in \`\`\`json or any other formatting.

Provide a detailed implementation guide as a pure JSON object with the following structure:
{
  "setup": {
    "prerequisites": ["list of required tools, versions, and access"],
    "environment_setup": [
      {
        "step": 1,
        "title": "Step title",
        "description": "What this step does",
        "commands": ["actual commands to run"]
      }
    ],
    "database_setup": "SQL or setup script for database initialization",
    "configuration": [
      {
        "key": "ENV_VAR_NAME",
        "value": "example_value",
        "description": "What this configures",
        "required": true
      }
    ]
  },
  "code_templates": [
    {
      "name": "Template name",
      "language": "java/python/etc",
      "description": "What this template does",
      "code": "actual code template",
      "usage_notes": "how to use this template"
    }
  ],
  "testing": {
    "unit_testing": "Unit testing strategy and approach",
    "integration_testing": "Integration testing strategy",
    "test_examples": [
      {
        "name": "Test name",
        "type": "unit/integration/e2e",
        "description": "What this tests",
        "code": "test code",
        "language": "java/python/etc"
      }
    ]
  },
  "deployment": {
    "containerization": "Docker setup and Dockerfile",
    "kubernetes_config": "Kubernetes manifests",
    "ci_cd_pipeline": "CI/CD pipeline configuration",
    "deployment_steps": ["step-by-step deployment instructions"]
  },
  "ica_compliance": {
    "rules_applied": ["list of ICA rules applied to this modernization"],
    "compliance_checklist": [
      {
        "rule_id": "ICA-001",
        "rule_name": "Rule name",
        "requirement": "What needs to be implemented",
        "implementation_notes": "How to implement this rule",
        "validation_method": "How to validate compliance",
        "status": "pending"
      }
    ],
    "validation_criteria": ["list of validation criteria for ICA compliance"]
  }
}

Focus on:
1. **Setup**: Specific prerequisites and environment setup for ${technologiesStr}
2. **Code Templates**: Real, production-ready code templates for ${recommendations.target_architecture.style} architecture
3. **Testing**: Comprehensive testing strategies with actual test examples
4. **Deployment**: Container and Kubernetes configs for ${recommendations.target_architecture.deployment}
5. **ICA Compliance**: Include specific ICA rules that apply to this modernization, with detailed compliance checklist items for each rule

Make it specific to the technologies and architecture chosen, not generic. Ensure the ica_compliance section includes concrete, actionable compliance items based on IBM Cloud Architecture standards.

REMINDER: Return the JSON object directly without any markdown code block formatting.`;

    // Log request
    logICARequest('implementation_guide', projectId, {
      message: prompt.substring(0, 500) + '...',
      sessionId,
    });

    const response = await agent.chat({
      projectId,
      analysisId: projectId, // Use projectId as analysisId for this context
      message: prompt,
      context: sessionId ? {
        previousMessages: [{
          role: 'assistant',
          content: `Previous session context: Generated recommendations for ${recommendations.strategy} strategy with ${recommendations.components.length} components.`
        }]
      } : undefined,
    });

    console.log('✅ [Implementation Guide] Received response from ICA Agent');
    
    // Log response
    logICAResponse('implementation_guide', projectId, response);
    
    // Parse the agent's response
    const guide = parseImplementationGuide(response as any);
    
    // Log parsing result
    logParsingResult('implementation_guide', projectId, guide, true);
    
    // Generate current system architecture diagram
    const currentDiagram = generateArchitectureDiagram(recommendations);
    
    // Generate proposed system architecture diagram using ICA Agent
    let proposedArchitecture = null;
    try {
      console.log('🏗️ [Implementation Guide] Generating proposed architecture diagram...');
      proposedArchitecture = await generateProposedArchitectureDiagram(recommendations, sessionId);
      console.log('✅ [Implementation Guide] Proposed architecture generated successfully');
    } catch (error: any) {
      console.error('❌ [Implementation Guide] Failed to generate proposed architecture:', error.message);
      console.log('⚠️ [Implementation Guide] Continuing without proposed architecture');
    }
    
    // Merge with architecture and compliance from recommendations
    guide.architecture = {
      // Current system
      diagram: currentDiagram,
      description: `Current legacy mainframe architecture built on CICS transaction processing with ${recommendations.components.length} COBOL-based components. The system uses DB2 for relational data, VSAM for file storage, and JCL for batch processing. This monolithic architecture requires modernization to improve scalability, maintainability, and cloud readiness.`,
      components: [
        'Legacy Mainframe (CICS)',
        'Transaction Manager',
        'Batch Job Scheduler (JCL)',
        ...recommendations.components.map(c => `${c.name} (COBOL Module)`),
        'DB2 Database',
        'VSAM File System',
        'Legacy Reporting System'
      ],
      integration_points: [
        'CICS Transaction Processing',
        'DB2 Database Connections',
        'VSAM File Access',
        'JCL Batch Jobs',
        'Legacy Report Generation',
        'Mainframe Terminal Access'
      ],
      
      // Proposed system (if generated successfully)
      ...(proposedArchitecture && {
        proposed_diagram: proposedArchitecture.diagram,
        proposed_description: proposedArchitecture.description,
        proposed_components: proposedArchitecture.components,
        proposed_integration_points: proposedArchitecture.integration_points,
      }),
    };
    
    guide.component_specifications = recommendations.components.map(comp => ({
      name: comp.name,
      description: `Modernized ${comp.name} component migrating from ${comp.current_technology} to ${comp.recommended_technology}`,
      responsibilities: [
        'Handle business logic',
        'Expose REST APIs',
        'Manage data persistence',
      ],
      api_specification: generateAPISpec(comp),
      data_model: `Entity: ${comp.name}\nAttributes: id, name, status, created_at, updated_at`,
      technology_stack: [comp.recommended_technology, ...recommendations.target_architecture.technologies.slice(0, 3)],
      dependencies: recommendations.target_architecture.technologies,
      implementation_steps: [
        'Set up project structure',
        'Implement data models',
        'Create API endpoints',
        'Add business logic',
        'Write tests',
        'Deploy to cloud',
      ],
    }));
    
    // Only generate compliance checklist if ICA Agent didn't provide one
    if (!guide.ica_compliance || !guide.ica_compliance.compliance_checklist || guide.ica_compliance.compliance_checklist.length === 0) {
      console.log('⚠️ [Implementation Guide] ICA Agent did not provide compliance checklist, generating fallback');
      guide.ica_compliance = {
        rules_applied: recommendations.components.flatMap(c => c.ica_rules).filter(r => r && r.trim() !== ''),
        compliance_checklist: generateComplianceChecklist(recommendations),
        validation_criteria: [
          'All ICA rules applied correctly',
          'Security standards met',
          'Performance benchmarks achieved',
          'Code quality standards maintained',
        ],
      };
    } else {
      console.log(`✅ [Implementation Guide] Using ICA Agent compliance checklist (${guide.ica_compliance.compliance_checklist.length} items)`);
    }
    
    console.log('✅ [Implementation Guide] Guide generated successfully with ICA Agent');
    return guide;
    
  } catch (error: any) {
    console.error('❌ [Implementation Guide] Error calling ICA Agent:', error.message);
    console.log('⚠️ [Implementation Guide] Falling back to default guide');
    
    // Log error
    logParsingResult('implementation_guide', projectId, {}, false, error);
    
    // Fall back to default guide
    const guide = getDefaultImplementationGuide(recommendations);
    console.log('✅ [Implementation Guide] Using default guide as fallback');
    return guide;
  }
}

/**
 * Generate architecture diagram from recommendations
 * Used by generateImplementationGuide()
 */
function generateArchitectureDiagram(recommendations: RecommendationsResponse): string {
  const componentNames = recommendations.components.map(c => c.name);
  
  // Sanitize component names for Mermaid diagram
  const sanitizeForMermaid = (name: string): string => {
    return name
      .replace(/[()[\]{}<>]/g, '')
      .replace(/[+&]/g, 'and')
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Generate detailed legacy architecture based on components
  const sanitizedComponents = componentNames.map(name => sanitizeForMermaid(name));
  
  // Build a comprehensive legacy architecture diagram
  let diagram = 'graph TD\n';
  
  // Legacy entry points
  diagram += '    A[Legacy Mainframe CICS] --> B[Transaction Manager]\n';
  diagram += '    A --> C[Batch Job Scheduler]\n';
  
  // Component processing
  if (sanitizedComponents.length === 0) {
    // Generic legacy components
    diagram += '    B --> D[Business Logic COBOL]\n';
    diagram += '    B --> E[Data Access Layer]\n';
    diagram += '    C --> F[Batch Processing JCL]\n';
    diagram += '    D --> G[DB2 Database]\n';
    diagram += '    E --> G\n';
    diagram += '    F --> G\n';
    diagram += '    G --> H[VSAM Files]\n';
    diagram += '    B --> I[Legacy Reports]\n';
  } else {
    // Map components to legacy architecture
    diagram += '    B --> D[Transaction Processing]\n';
    
    // Add each component as a legacy module
    sanitizedComponents.forEach((comp, index) => {
      const nodeId = String.fromCharCode(69 + index); // E, F, G, etc.
      diagram += `    D --> ${nodeId}[${comp} Module]\n`;
    });
    
    // Data layer
    const lastNodeId = String.fromCharCode(69 + sanitizedComponents.length);
    diagram += `    D --> ${lastNodeId}[DB2 Database]\n`;
    
    // Batch processing
    const batchNodeId = String.fromCharCode(69 + sanitizedComponents.length + 1);
    diagram += `    C --> ${batchNodeId}[Batch Jobs]\n`;
    diagram += `    ${batchNodeId} --> ${lastNodeId}\n`;
    
    // File storage
    const fileNodeId = String.fromCharCode(69 + sanitizedComponents.length + 2);
    diagram += `    ${lastNodeId} --> ${fileNodeId}[VSAM Files]\n`;
    
    // Legacy reporting
    const reportNodeId = String.fromCharCode(69 + sanitizedComponents.length + 3);
    diagram += `    D --> ${reportNodeId}[Legacy Reports]\n`;
  }
  
  return diagram;
}

/**
 * Generate proposed architecture diagram using ICA Agent
 * This creates a modern, technology-specific architecture based on recommendations
 */
async function generateProposedArchitectureDiagram(
  recommendations: RecommendationsResponse,
  sessionId?: string
): Promise<{
  diagram: string;
  description: string;
  components: string[];
  integration_points: string[];
}> {
  console.log('🏗️ [Proposed Architecture] Generating proposed system architecture...');
  
  try {
    const agent = getRecommendationsAgent();
    
    const componentsList = recommendations.components
      .map(c => `- ${c.name}: ${c.current_technology} → ${c.recommended_technology}`)
      .join('\n');
    
    const technologiesStr = recommendations.target_architecture.technologies.join(', ');
    
    const prompt = `Generate a detailed Mermaid.js architecture diagram for the PROPOSED modernized system based on these recommendations.

Strategy: ${recommendations.strategy}
Target Architecture: ${recommendations.target_architecture.style}
Technologies: ${technologiesStr}
Deployment: ${recommendations.target_architecture.deployment}

Components to Modernize:
${componentsList}

Match the same Mermaid style and output quality used in the markdown documentation diagrams.

Create a Mermaid diagram that follows this exact documentation-friendly pattern:
- Use a single \`\`\`mermaid code block in your internal reasoning, but return only JSON
- Prefer graph TD or graph TB
- Keep the diagram readable and not overly wide
- Show the actual major layers and flow of the proposed system
- Include entry points, core services, data stores, integration points, and outputs where relevant
- Use concise node labels
- Use GitHub-style Mermaid syntax that renders reliably in ReactMarkdown + Mermaid

Architecture expectations:
- Show the modernization target as a realistic production-ready architecture
- Reflect the chosen technologies: ${technologiesStr}
- Include only the most important 8-12 nodes
- Keep relationships simple and obvious
- Prefer vertical layering over wide horizontal branching

CRITICAL SYNTAX RULES:
- Node labels must avoid parentheses, forward slashes, backslashes, and angle brackets
- Only use letters, numbers, spaces, hyphens, colons, commas, and periods in labels
- Use only valid Mermaid arrows like --> or -->|label|
- Do not include invalid arrow text patterns
- Ensure the diagram is compatible with the same Mermaid renderer used by project and file description markdown views

Return ONLY a JSON object with this shape:
{
  "diagram": "graph TD\\n    A[Client Applications] --> B[API Gateway]\\n    B --> C[Core Service]",
  "description": "Comprehensive description of the proposed architecture explaining the modernization approach, major layers, and interaction flow",
  "components": ["API Gateway", "Core Service", "Event Bus", "PostgreSQL Database"],
  "integration_points": ["External API Gateway", "Observability Stack", "Identity Provider"]
}

The diagram must be specific to this modernization plan and should look like a markdown-embedded Mermaid diagram that will render cleanly in documentation.`;

    // Log request (use 'implementation_guide' type as it's the closest match)
    logICARequest('implementation_guide', 'architecture-generation', {
      message: prompt.substring(0, 500) + '...',
      sessionId,
    });

    const response = await agent.chat({
      projectId: 'architecture-generation',
      analysisId: 'architecture-generation',
      message: prompt,
      context: sessionId ? {
        previousMessages: [{
          role: 'assistant',
          content: 'Previous session context for architecture generation'
        }]
      } : undefined,
    });

    console.log('✅ [Proposed Architecture] Received response from ICA Agent');
    
    // Log response
    logICAResponse('implementation_guide', 'architecture-generation', response);
    
    // Parse the response
    let parsed: any;
    let responseText = '';
    
    if (typeof response === 'string') {
      responseText = response;
    } else if (response && typeof response === 'object') {
      responseText = JSON.stringify(response);
    }
    
    // Remove markdown code blocks
    let jsonText = responseText.trim();
    jsonText = jsonText.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
    
    // Extract JSON object
    const firstBrace = jsonText.indexOf('{');
    const lastBrace = jsonText.lastIndexOf('}');
    
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      jsonText = jsonText.substring(firstBrace, lastBrace + 1);
    }
    
    // Normalize newlines
    jsonText = jsonText.replace(/\\n\\n/g, '\\n').replace(/\n\n/g, '\n');
    
    parsed = JSON.parse(jsonText);
    
    // Validate and sanitize the diagram
    if (!parsed.diagram || typeof parsed.diagram !== 'string') {
      throw new Error('Invalid diagram in response');
    }
    
    // Sanitize component names in the diagram
    const sanitizeForMermaid = (name: string): string => {
      return name
        .replace(/[()[\]{}<>]/g, '')
        .replace(/[+&]/g, 'and')
        .replace(/[^a-zA-Z0-9\s-]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    };
    
    // Sanitize diagram content
    const sanitizedDiagram = parsed.diagram
      .split('\n')
      .map((line: string) => {
        if (line.includes('[') && line.includes(']')) {
          return line.replace(/\[([^\]]*)\]/g, (match: string, content: string) => {
            return `[${sanitizeForMermaid(content)}]`;
          });
        }
        return line;
      })
      .join('\n');
    
    const result = {
      diagram: sanitizedDiagram,
      description: parsed.description || 'Modern cloud-native architecture',
      components: Array.isArray(parsed.components) ? parsed.components : [],
      integration_points: Array.isArray(parsed.integration_points) ? parsed.integration_points : [],
    };
    
    console.log('✅ [Proposed Architecture] Successfully generated proposed architecture');
    console.log(`   - Components: ${result.components.length}`);
    console.log(`   - Integration points: ${result.integration_points.length}`);
    
    // Log parsing result (use 'implementation_guide' type)
    logParsingResult('implementation_guide', 'architecture-generation', result, true);
    
    return result;
    
  } catch (error: any) {
    console.error('❌ [Proposed Architecture] Error generating proposed architecture:', error.message);
    
    // Log error
    logParsingResult('implementation_guide', 'architecture-generation', {}, false, error);
    
    // Return fallback architecture
    console.log('⚠️ [Proposed Architecture] Using fallback architecture');
    return generateFallbackProposedArchitecture(recommendations);
  }
}

/**
 * Generate fallback proposed architecture when ICA Agent fails
 */
function generateFallbackProposedArchitecture(
  recommendations: RecommendationsResponse
): {
  diagram: string;
  description: string;
  components: string[];
  integration_points: string[];
} {
  const componentNames = recommendations.components.map(c => c.name);
  const technologies = recommendations.target_architecture.technologies;
  
  // Sanitize component names
  const sanitizeForMermaid = (name: string): string => {
    return name
      .replace(/[()[\]{}<>]/g, '')
      .replace(/[+&]/g, 'and')
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  };
  
  const service1 = sanitizeForMermaid(componentNames[0] || 'Transaction Service');
  const service2 = sanitizeForMermaid(componentNames[1] || 'Business Logic Service');
  const service3 = sanitizeForMermaid(componentNames[2] || 'Data Service');
  
  // Generate a comprehensive modern architecture diagram
  const diagram = `graph TD
    A[API Gateway] --> B[Service Mesh]
    B --> C[${service1}]
    B --> D[${service2}]
    B --> E[${service3}]
    C --> F[Event Bus]
    D --> F
    E --> F
    F --> G[PostgreSQL]
    F --> H[Redis Cache]
    C --> I[External APIs]
    B --> J[Monitoring]
    B --> K[Logging]`;
  
  return {
    diagram,
    description: `Modern ${recommendations.target_architecture.style} architecture leveraging ${technologies.join(', ')} for cloud-native deployment. This architecture implements microservices patterns with API Gateway for routing, Service Mesh for service-to-service communication, Event Bus for asynchronous processing, and modern data stores for scalability and performance.`,
    components: [
      'API Gateway (Kong/AWS API Gateway)',
      'Service Mesh (Istio/Linkerd)',
      `${service1} (${technologies[0] || 'Spring Boot'})`,
      `${service2} (${technologies[0] || 'Spring Boot'})`,
      `${service3} (${technologies[0] || 'Spring Boot'})`,
      'Event Bus (Kafka/RabbitMQ)',
      'PostgreSQL Database',
      'Redis Cache',
    ],
    integration_points: [
      'External APIs',
      'Monitoring (Prometheus/Grafana)',
      'Logging (ELK Stack)',
      'CI/CD Pipeline',
    ],
  };
}

/**
 * Generate API specification for a component
 * Used by generateImplementationGuide()
 */
function generateAPISpec(component: ComponentRecommendation): string {
  return `openapi: 3.0.0
info:
  title: ${component.name} API
  version: 1.0.0
paths:
  /api/v1/${component.name.toLowerCase().replace(/\s+/g, '-')}:
    get:
      summary: Get ${component.name} data
      responses:
        '200':
          description: Success`;
}

/**
 * Generate compliance checklist from recommendations
 * Used by generateImplementationGuide()
 */
function generateComplianceChecklist(recommendations: RecommendationsResponse): Array<{
  rule_id: string;
  rule_name: string;
  requirement: string;
  implementation_notes: string;
  validation_method: string;
  status?: 'pending' | 'in_progress' | 'completed';
}> {
  const allRules = recommendations.components.flatMap(c => c.ica_rules).filter(r => r && r.trim() !== '');
  const uniqueRules = Array.from(new Set(allRules));
  
  return uniqueRules.map((rule, index) => ({
    rule_id: `ICA-${String(index + 1).padStart(3, '0')}`,
    rule_name: rule,
    requirement: `Implement ${rule} according to ICA standards`,
    implementation_notes: `Apply ${rule} to relevant components during modernization`,
    validation_method: 'Code review and automated testing',
    status: 'pending' as const,
  }));
}

/**
 * Parse implementation guide response from ICA Agent
 */
function parseImplementationGuide(responseText: any): ImplementationGuide {
  console.log('🔍 [Implementation Guide] Parsing response...');
  console.log('📦 [Implementation Guide] Response type:', typeof responseText);

  try {
    let parsed: any;
    
    // Handle different response formats
    if (typeof responseText === 'string') {
      // Response is a string (already extracted by ica-agent.ts)
      console.log('📝 [Implementation Guide] Response is string, length:', responseText.length);
      
      let jsonText = responseText.trim();

      // Remove markdown code blocks if present (handle both ```json and ``` variants)
      jsonText = jsonText.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
      
      // Remove any leading/trailing whitespace and newlines
      jsonText = jsonText.trim();

      // Try to extract JSON object - look for the outermost braces
      const firstBrace = jsonText.indexOf('{');
      const lastBrace = jsonText.lastIndexOf('}');
      
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        jsonText = jsonText.substring(firstBrace, lastBrace + 1);
      }

      // CRITICAL FIX: Remove double newlines that break JSON parsing
      // The ICA Agent returns JSON with \n\n throughout, which needs to be normalized
      jsonText = jsonText.replace(/\\n\\n/g, '\\n');
      
      // Also handle cases where there might be literal newlines
      jsonText = jsonText.replace(/\n\n/g, '\n');

      console.log('📝 [Implementation Guide] Parsing JSON string (first 500 chars):', jsonText.substring(0, 500));
      console.log('📝 [Implementation Guide] JSON string length:', jsonText.length);
      
      // Parse the JSON
      parsed = JSON.parse(jsonText);
      console.log('✅ [Implementation Guide] Successfully parsed JSON from string');
      console.log('📊 [Implementation Guide] Parsed keys:', Object.keys(parsed));
    } else if (typeof responseText === 'object' && responseText !== null) {
      // Response is already an object
      console.log('📦 [Implementation Guide] Response is object');
      
      // CRITICAL FIX: Handle ICA Agent nested outputs structure
      // The actual response structure is: response.outputs[0].outputs[0].results.message.data.text
      if (Array.isArray(responseText.outputs) && responseText.outputs.length > 0) {
        console.log('🔍 [Implementation Guide] Found ICA Agent outputs array structure');
        
        try {
          // Navigate through the nested structure
          const firstOutput = responseText.outputs[0];
          console.log('📊 [Implementation Guide] First output keys:', Object.keys(firstOutput || {}));
          
          if (firstOutput && Array.isArray(firstOutput.outputs) && firstOutput.outputs.length > 0) {
            const nestedOutput = firstOutput.outputs[0];
            console.log('📊 [Implementation Guide] Nested output keys:', Object.keys(nestedOutput || {}));
            
            if (nestedOutput && nestedOutput.results && nestedOutput.results.message) {
              const message = nestedOutput.results.message;
              console.log('📊 [Implementation Guide] Message keys:', Object.keys(message || {}));
              console.log('📊 [Implementation Guide] Message.data keys:', Object.keys(message.data || {}));
              
              // CRITICAL FIX: Extract text from the correct nested path
              // The actual structure is: message.data.text (contains the JSON string)
              // NOT message.text
              let messageText = '';
              
              if (message.data && typeof message.data.text === 'string') {
                messageText = message.data.text;
                console.log('✅ [Implementation Guide] Found message.data.text');
              } else if (typeof message.text === 'string') {
                messageText = message.text;
                console.log('✅ [Implementation Guide] Found message.text (fallback)');
              } else if (typeof message === 'string') {
                messageText = message;
                console.log('✅ [Implementation Guide] Message itself is a string (fallback)');
              }
              
              console.log('📝 [Implementation Guide] Extracted message text length:', messageText.length);
              console.log('📝 [Implementation Guide] First 200 chars:', messageText.substring(0, 200));
              
              if (messageText) {
                // Remove markdown code fences
                messageText = messageText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
                
                // Extract JSON from the text
                const firstBrace = messageText.indexOf('{');
                const lastBrace = messageText.lastIndexOf('}');
                
                if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                  messageText = messageText.substring(firstBrace, lastBrace + 1);
                  
                  // Normalize newlines - CRITICAL for ICA Agent responses
                  messageText = messageText.replace(/\\n\\n/g, '\\n').replace(/\n\n/g, '\n');
                  
                  console.log('📝 [Implementation Guide] Parsing extracted JSON (first 500 chars):', messageText.substring(0, 500));
                  console.log('📝 [Implementation Guide] JSON string length after extraction:', messageText.length);
                  
                  parsed = JSON.parse(messageText);
                  console.log('✅ [Implementation Guide] Successfully parsed JSON from ICA Agent nested structure');
                  console.log('📊 [Implementation Guide] Parsed keys:', Object.keys(parsed));
                } else {
                  console.error('❌ [Implementation Guide] Could not find JSON braces in message text');
                  console.error('❌ [Implementation Guide] Message text sample:', messageText.substring(0, 500));
                  parsed = {};
                }
              } else {
                console.error('❌ [Implementation Guide] No message text found in nested structure');
                console.error('❌ [Implementation Guide] Message structure:', JSON.stringify(message, null, 2).substring(0, 500));
                parsed = {};
              }
            } else {
              console.error('❌ [Implementation Guide] Invalid nested output structure');
              parsed = {};
            }
          } else {
            console.error('❌ [Implementation Guide] Invalid first output structure');
            parsed = {};
          }
        } catch (error: any) {
          console.error('❌ [Implementation Guide] Error parsing ICA Agent nested structure:', error.message);
          parsed = {};
        }
      }
      // Check for nested messages array structure (old format)
      else if (Array.isArray(responseText.messages) && responseText.messages.length > 0) {
        console.log('📨 [Implementation Guide] Found messages array, extracting from first message');
        const firstMessage = responseText.messages[0];
        if (firstMessage.message) {
          const messageText = firstMessage.message;
          console.log('📝 [Implementation Guide] Message text length:', messageText.length);
          
          // Try to parse the entire message as JSON
          try {
            parsed = JSON.parse(messageText);
            console.log('✅ [Implementation Guide] Successfully parsed message as JSON');
          } catch (e) {
            // If that fails, try to extract JSON from the text
            const jsonMatch = messageText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              parsed = JSON.parse(jsonMatch[0]);
              console.log('✅ [Implementation Guide] Extracted and parsed JSON from message');
            } else {
              console.warn('⚠️ [Implementation Guide] Could not find JSON in message');
              parsed = {};
            }
          }
        } else {
          console.warn('⚠️ [Implementation Guide] Message object has no message field');
          parsed = {};
        }
      } else if (responseText.message) {
        // Extract from message field (old format)
        console.log('📨 [Implementation Guide] Found message field');
        const messageText = responseText.message;
        const jsonMatch = messageText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        } else {
          parsed = responseText;
        }
      } else {
        // Use response directly
        console.log('📦 [Implementation Guide] Using response object directly');
        parsed = responseText;
      }
    } else {
      throw new Error('Invalid response format');
    }

    console.log('🔍 [Implementation Guide] Parsed object keys:', Object.keys(parsed));

    // Validate and ensure all required fields exist with proper defaults
    const guide: ImplementationGuide = {
      architecture: parsed.architecture || {
        diagram: 'graph TD\n  A[Legacy System] --> B[Modern System]',
        description: 'Architecture overview',
        components: [],
        integration_points: [],
      },
      component_specifications: Array.isArray(parsed.component_specifications)
        ? parsed.component_specifications
        : [],
      setup: {
        prerequisites: Array.isArray(parsed.setup?.prerequisites)
          ? parsed.setup.prerequisites
          : [],
        environment_setup: Array.isArray(parsed.setup?.environment_setup)
          ? parsed.setup.environment_setup
          : [],
        database_setup: parsed.setup?.database_setup || '',
        configuration: Array.isArray(parsed.setup?.configuration)
          ? parsed.setup.configuration
          : [],
      },
      code_templates: Array.isArray(parsed.code_templates)
        ? parsed.code_templates
        : [],
      testing: {
        unit_testing: parsed.testing?.unit_testing || '',
        integration_testing: parsed.testing?.integration_testing || '',
        test_examples: Array.isArray(parsed.testing?.test_examples)
          ? parsed.testing.test_examples
          : [],
      },
      deployment: {
        containerization: parsed.deployment?.containerization || '',
        kubernetes_config: parsed.deployment?.kubernetes_config || '',
        ci_cd_pipeline: parsed.deployment?.ci_cd_pipeline || '',
        deployment_steps: Array.isArray(parsed.deployment?.deployment_steps)
          ? parsed.deployment.deployment_steps
          : [],
      },
      ica_compliance: parsed.ica_compliance || {
        rules_applied: [],
        compliance_checklist: [],
        validation_criteria: [],
      },
    };

    console.log('✅ [Implementation Guide] Successfully parsed guide');
    console.log(`   - Prerequisites: ${guide.setup.prerequisites.length}`);
    console.log(`   - Environment steps: ${guide.setup.environment_setup.length}`);
    console.log(`   - Code templates: ${guide.code_templates.length}`);
    console.log(`   - Test examples: ${guide.testing.test_examples.length}`);
    
    return guide;

  } catch (error: any) {
    console.error('❌ [Implementation Guide] Parsing error:', error.message);
    console.error('❌ [Implementation Guide] Response:', responseText);
    throw error;
  }
}

/**
 * Get default implementation guide when ICA Agent fails
 * Exported for use in recommendations route when guide is not pre-generated
 */
export function getDefaultImplementationGuide(
  recommendations: RecommendationsResponse
): ImplementationGuide {
  console.log('⚠️ [Implementation Guide] Using default guide');

  const componentNames = recommendations.components.map(c => c.name);
  const technologies = recommendations.target_architecture.technologies;

  // Sanitize component names for Mermaid diagram (remove special chars)
  const sanitizeForMermaid = (name: string): string => {
    return name
      .replace(/[()[\]{}<>]/g, '') // Remove brackets and parentheses
      .replace(/[+&]/g, 'and')      // Replace + and & with 'and'
      .replace(/[^a-zA-Z0-9\s-]/g, '') // Remove other special chars
      .replace(/\s+/g, ' ')         // Normalize whitespace
      .trim();
  };

  // Generate diagram with safe component names
  const service1 = sanitizeForMermaid(componentNames[0] || 'Service 1');
  const service2 = sanitizeForMermaid(componentNames[1] || 'Service 2');
  const service3 = sanitizeForMermaid(componentNames[2] || 'Service 3');

  // Build detailed legacy architecture diagram
  const sanitizedComponents = componentNames.map(name => sanitizeForMermaid(name));
  
  let diagram = 'graph TD\n';
  diagram += '    A[Legacy Mainframe CICS] --> B[Transaction Manager]\n';
  diagram += '    A --> C[Batch Job Scheduler]\n';
  
  if (sanitizedComponents.length === 0) {
    diagram += '    B --> D[Business Logic COBOL]\n';
    diagram += '    B --> E[Data Access Layer]\n';
    diagram += '    C --> F[Batch Processing JCL]\n';
    diagram += '    D --> G[DB2 Database]\n';
    diagram += '    E --> G\n';
    diagram += '    F --> G\n';
    diagram += '    G --> H[VSAM Files]\n';
    diagram += '    B --> I[Legacy Reports]\n';
  } else {
    diagram += '    B --> D[Transaction Processing]\n';
    
    sanitizedComponents.forEach((comp, index) => {
      const nodeId = String.fromCharCode(69 + index);
      diagram += `    D --> ${nodeId}[${comp} Module]\n`;
    });
    
    const lastNodeId = String.fromCharCode(69 + sanitizedComponents.length);
    diagram += `    D --> ${lastNodeId}[DB2 Database]\n`;
    
    const batchNodeId = String.fromCharCode(69 + sanitizedComponents.length + 1);
    diagram += `    C --> ${batchNodeId}[Batch Jobs]\n`;
    diagram += `    ${batchNodeId} --> ${lastNodeId}\n`;
    
    const fileNodeId = String.fromCharCode(69 + sanitizedComponents.length + 2);
    diagram += `    ${lastNodeId} --> ${fileNodeId}[VSAM Files]\n`;
    
    const reportNodeId = String.fromCharCode(69 + sanitizedComponents.length + 3);
    diagram += `    D --> ${reportNodeId}[Legacy Reports]\n`;
  }

  return {
    architecture: {
      diagram: diagram,
      description: `Current legacy mainframe architecture built on CICS transaction processing with ${componentNames.length} COBOL-based components. The system uses DB2 for relational data, VSAM for file storage, and JCL for batch processing. This monolithic architecture requires modernization to improve scalability, maintainability, and cloud readiness.`,
      components: [
        'Legacy Mainframe (CICS)',
        'Transaction Manager',
        'Batch Job Scheduler (JCL)',
        ...componentNames.map(name => `${name} (COBOL Module)`),
        'DB2 Database',
        'VSAM File System',
        'Legacy Reporting System'
      ],
      integration_points: [
        'CICS Transaction Processing',
        'DB2 Database Connections',
        'VSAM File Access',
        'JCL Batch Jobs',
        'Legacy Report Generation',
        'Mainframe Terminal Access'
      ],
    },
    component_specifications: recommendations.components.map(comp => ({
      name: comp.name,
      description: `Modernized ${comp.name} component`,
      responsibilities: [
        'Handle business logic',
        'Expose REST APIs',
        'Manage data persistence',
      ],
      api_specification: `openapi: 3.0.0
info:
  title: ${comp.name} API
  version: 1.0.0
paths:
  /api/v1/${comp.name.toLowerCase().replace(/\s+/g, '-')}:
    get:
      summary: Get ${comp.name} data
      responses:
        '200':
          description: Success`,
      data_model: `Entity: ${comp.name}\nAttributes: id, name, status, created_at, updated_at`,
      technology_stack: [comp.recommended_technology, ...technologies.slice(0, 3)],
      dependencies: technologies,
      implementation_steps: [
        'Set up project structure',
        'Implement data models',
        'Create API endpoints',
        'Add business logic',
        'Write tests',
        'Deploy to cloud',
      ],
    })),
    setup: {
      prerequisites: [
        'Java 17+ or Python 3.9+',
        'Docker and Docker Compose',
        'Kubernetes CLI (kubectl)',
        'Cloud provider account (AWS/Azure/GCP)',
        'Git and GitHub account',
      ],
      environment_setup: [
        {
          step: 1,
          title: 'Install Development Tools',
          description: 'Set up required development environment',
          commands: [
            'brew install openjdk@17',
            'brew install docker',
            'brew install kubectl',
          ],
        },
        {
          step: 2,
          title: 'Clone Repository',
          description: 'Clone the project repository',
          commands: [
            'git clone <repository-url>',
            'cd <project-directory>',
          ],
        },
        {
          step: 3,
          title: 'Install Dependencies',
          description: 'Install project dependencies',
          commands: [
            'npm install',
            'pip install -r requirements.txt',
          ],
        },
      ],
      database_setup: `CREATE DATABASE modernized_app;
CREATE TABLE entities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`,
      configuration: [
        {
          key: 'DATABASE_URL',
          value: 'postgresql://localhost:5432/modernized_app',
          description: 'Database connection string',
          required: true,
        },
        {
          key: 'API_PORT',
          value: '8080',
          description: 'API server port',
          required: true,
        },
      ],
    },
    code_templates: [
      {
        name: 'REST API Controller (Java)',
        language: 'java',
        description: 'Spring Boot REST controller with full CRUD operations',
        code: `@RestController
@RequestMapping("/api/v1/entities")
@Validated
public class EntityController {
    
    @Autowired
    private EntityService service;
    
    @GetMapping
    public ResponseEntity<List<Entity>> getAll() {
        return ResponseEntity.ok(service.findAll());
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<Entity> getById(@PathVariable Long id) {
        return service.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }
    
    @PostMapping
    public ResponseEntity<Entity> create(@Valid @RequestBody Entity entity) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.save(entity));
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<Entity> update(@PathVariable Long id,
                                        @Valid @RequestBody Entity entity) {
        return service.update(id, entity)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}`,
        usage_notes: 'Replace Entity with your domain model. Add @PreAuthorize for security.',
      },
      {
        name: 'Service Layer (Java)',
        language: 'java',
        description: 'Business logic service with transaction management',
        code: `@Service
@Transactional
public class EntityService {
    
    @Autowired
    private EntityRepository repository;
    
    @Autowired
    private EntityMapper mapper;
    
    public List<Entity> findAll() {
        return repository.findAll();
    }
    
    public Optional<Entity> findById(Long id) {
        return repository.findById(id);
    }
    
    public Entity save(Entity entity) {
        validateEntity(entity);
        return repository.save(entity);
    }
    
    public Optional<Entity> update(Long id, Entity entity) {
        return repository.findById(id)
            .map(existing -> {
                mapper.updateEntity(existing, entity);
                return repository.save(existing);
            });
    }
    
    public void delete(Long id) {
        repository.deleteById(id);
    }
    
    private void validateEntity(Entity entity) {
        if (entity.getName() == null || entity.getName().isEmpty()) {
            throw new ValidationException("Name is required");
        }
    }
}`,
        usage_notes: 'Add caching with @Cacheable for read operations.',
      },
      {
        name: 'Repository Interface (Java)',
        language: 'java',
        description: 'JPA repository with custom queries',
        code: `@Repository
public interface EntityRepository extends JpaRepository<Entity, Long> {
    
    List<Entity> findByStatus(String status);
    
    @Query("SELECT e FROM Entity e WHERE e.name LIKE %:name%")
    List<Entity> searchByName(@Param("name") String name);
    
    @Query("SELECT e FROM Entity e WHERE e.createdAt >= :startDate")
    List<Entity> findRecentEntities(@Param("startDate") LocalDateTime startDate);
    
    @Modifying
    @Query("UPDATE Entity e SET e.status = :status WHERE e.id = :id")
    int updateStatus(@Param("id") Long id, @Param("status") String status);
}`,
        usage_notes: 'Use @EntityGraph to optimize fetch strategies.',
      },
      {
        name: 'FastAPI Endpoint (Python)',
        language: 'python',
        description: 'Python FastAPI REST endpoint with validation',
        code: `from fastapi import APIRouter, HTTPException, Depends
from typing import List
from pydantic import BaseModel

router = APIRouter(prefix="/api/v1/entities", tags=["entities"])

class EntityCreate(BaseModel):
    name: str
    status: str

class EntityResponse(BaseModel):
    id: int
    name: str
    status: str
    created_at: datetime

@router.get("/", response_model=List[EntityResponse])
async def get_all_entities(db: Session = Depends(get_db)):
    entities = db.query(Entity).all()
    return entities

@router.get("/{entity_id}", response_model=EntityResponse)
async def get_entity(entity_id: int, db: Session = Depends(get_db)):
    entity = db.query(Entity).filter(Entity.id == entity_id).first()
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return entity

@router.post("/", response_model=EntityResponse, status_code=201)
async def create_entity(entity: EntityCreate, db: Session = Depends(get_db)):
    db_entity = Entity(**entity.dict())
    db.add(db_entity)
    db.commit()
    db.refresh(db_entity)
    return db_entity`,
        usage_notes: 'Add authentication with OAuth2PasswordBearer.',
      },
      {
        name: 'Express.js API (TypeScript)',
        language: 'typescript',
        description: 'Node.js Express REST API with TypeScript',
        code: `import { Router, Request, Response } from 'express';
import { EntityService } from '../services/entity.service';
import { validateEntity } from '../middleware/validation';

const router = Router();
const entityService = new EntityService();

router.get('/entities', async (req: Request, res: Response) => {
  try {
    const entities = await entityService.findAll();
    res.json(entities);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/entities/:id', async (req: Request, res: Response) => {
  try {
    const entity = await entityService.findById(parseInt(req.params.id));
    if (!entity) {
      return res.status(404).json({ error: 'Entity not found' });
    }
    res.json(entity);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/entities', validateEntity, async (req: Request, res: Response) => {
  try {
    const entity = await entityService.create(req.body);
    res.status(201).json(entity);
  } catch (error) {
    res.status(400).json({ error: 'Invalid request' });
  }
});

export default router;`,
        usage_notes: 'Add JWT middleware for authentication.',
      },
      {
        name: 'Database Model (TypeScript)',
        language: 'typescript',
        description: 'TypeORM entity model',
        code: `import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('entities')
export class EntityModel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 50 })
  status: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}`,
        usage_notes: 'Add indexes for frequently queried columns.',
      },
      {
        name: 'Error Handler Middleware',
        language: 'typescript',
        description: 'Global error handling middleware',
        code: `import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
  }

  console.error('ERROR:', err);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  });
};`,
        usage_notes: 'Log errors to monitoring service like Sentry.',
      },
      {
        name: 'Authentication Middleware (JWT)',
        language: 'typescript',
        description: 'JWT authentication middleware',
        code: `import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface JwtPayload {
  userId: string;
  email: string;
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};`,
        usage_notes: 'Store JWT_SECRET in environment variables.',
      },
      {
        name: 'Docker Compose Configuration',
        language: 'yaml',
        description: 'Multi-service Docker Compose setup',
        code: `version: '3.8'

services:
  app:
    build: .
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/appdb
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
    networks:
      - app-network

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=appdb
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - app-network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - app-network

volumes:
  postgres-data:

networks:
  app-network:
    driver: bridge`,
        usage_notes: 'Add health checks for production deployments.',
      },
      {
        name: 'Kubernetes Deployment',
        language: 'yaml',
        description: 'Complete Kubernetes deployment manifest',
        code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: app-deployment
  labels:
    app: modernized-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: modernized-app
  template:
    metadata:
      labels:
        app: modernized-app
    spec:
      containers:
      - name: app
        image: your-registry/app:latest
        ports:
        - containerPort: 8080
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: database-url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: app-service
spec:
  selector:
    app: modernized-app
  ports:
  - protocol: TCP
    port: 80
    targetPort: 8080
  type: LoadBalancer`,
        usage_notes: 'Configure HPA for auto-scaling based on CPU/memory.',
      },
      {
        name: 'GitHub Actions CI/CD',
        language: 'yaml',
        description: 'Complete CI/CD pipeline with testing and deployment',
        code: `name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up JDK 17
        uses: actions/setup-java@v3
        with:
          java-version: '17'
          distribution: 'temurin'
      
      - name: Run tests
        run: mvn test
      
      - name: Generate coverage report
        run: mvn jacoco:report
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build application
        run: mvn clean package -DskipTests
      
      - name: Build Docker image
        run: docker build -t app:GITHUB_SHA .
      
      - name: Push to registry
        run: |
          echo DOCKER_PASSWORD | docker login -u DOCKER_USERNAME --password-stdin
          docker push app:GITHUB_SHA

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Deploy to Kubernetes
        run: |
          kubectl set image deployment/app-deployment app=app:GITHUB_SHA
          kubectl rollout status deployment/app-deployment`,
        usage_notes: 'Replace GITHUB_SHA with ${{ github.sha }} and secrets with ${{ secrets.NAME }}. Add security scanning with Snyk or Trivy.',
      },
      {
        name: 'Unit Test Example (Jest)',
        language: 'typescript',
        description: 'Comprehensive unit test with mocking',
        code: `import { EntityService } from '../services/entity.service';
import { EntityRepository } from '../repositories/entity.repository';

jest.mock('../repositories/entity.repository');

describe('EntityService', () => {
  let service: EntityService;
  let repository: jest.Mocked<EntityRepository>;

  beforeEach(() => {
    repository = new EntityRepository() as jest.Mocked<EntityRepository>;
    service = new EntityService(repository);
  });

  describe('findAll', () => {
    it('should return all entities', async () => {
      const mockEntities = [
        { id: 1, name: 'Entity 1', status: 'active' },
        { id: 2, name: 'Entity 2', status: 'inactive' },
      ];
      repository.findAll.mockResolvedValue(mockEntities);

      const result = await service.findAll();

      expect(result).toEqual(mockEntities);
      expect(repository.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('should create a new entity', async () => {
      const newEntity = { name: 'New Entity', status: 'active' };
      const savedEntity = { id: 1, ...newEntity };
      repository.save.mockResolvedValue(savedEntity);

      const result = await service.create(newEntity);

      expect(result).toEqual(savedEntity);
      expect(repository.save).toHaveBeenCalledWith(newEntity);
    });

    it('should throw error for invalid entity', async () => {
      const invalidEntity = { name: '', status: 'active' };

      await expect(service.create(invalidEntity)).rejects.toThrow('Name is required');
    });
  });
});`,
        usage_notes: 'Aim for 80%+ code coverage. Test edge cases.',
      },
      {
        name: 'Integration Test (Testcontainers)',
        language: 'java',
        description: 'Integration test with real database',
        code: `@SpringBootTest
@Testcontainers
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class EntityIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15")
        .withDatabaseName("testdb")
        .withUsername("test")
        .withPassword("test");

    @Autowired
    private EntityRepository repository;

    @Autowired
    private TestRestTemplate restTemplate;

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Test
    void shouldCreateAndRetrieveEntity() {
        // Given
        Entity entity = new Entity("Test Entity", "active");
        
        // When
        ResponseEntity<Entity> createResponse = restTemplate.postForEntity(
            "/api/v1/entities",
            entity,
            Entity.class
        );
        
        // Then
        assertThat(createResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(createResponse.getBody()).isNotNull();
        assertThat(createResponse.getBody().getName()).isEqualTo("Test Entity");
        
        // Verify in database
        Optional<Entity> saved = repository.findById(createResponse.getBody().getId());
        assertThat(saved).isPresent();
    }
}`,
        usage_notes: 'Use Testcontainers for realistic integration tests.',
      },
      {
        name: 'Logging Configuration',
        language: 'typescript',
        description: 'Structured logging with Winston',
        code: `import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'modernized-app' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    ),
  }));
}

export default logger;`,
        usage_notes: 'Send logs to centralized logging service like ELK or Datadog.',
      },
      {
        name: 'API Rate Limiting',
        language: 'typescript',
        description: 'Rate limiting middleware with Redis',
        code: `import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

export const apiLimiter = rateLimit({
  store: new RedisStore({
    client: redis,
    prefix: 'rate-limit:',
  }),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

export const strictLimiter = rateLimit({
  store: new RedisStore({
    client: redis,
    prefix: 'rate-limit-strict:',
  }),
  windowMs: 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 requests per minute
  message: 'Rate limit exceeded',
});`,
        usage_notes: 'Apply different limits for different endpoints.',
      },
    ],
    testing: {
      unit_testing: 'Use JUnit 5 for Java or pytest for Python. Aim for 80%+ code coverage.',
      integration_testing: 'Use Testcontainers for database integration tests. Test API endpoints with REST Assured.',
      test_examples: [
        {
          name: 'Unit Test Example',
          type: 'unit',
          description: 'Test service layer logic',
          code: `@Test
void testCreateEntity() {
    Entity entity = new Entity("Test");
    when(repository.save(any())).thenReturn(entity);
    
    Entity result = service.create(entity);
    
    assertNotNull(result);
    assertEquals("Test", result.getName());
}`,
          language: 'java',
        },
        {
          name: 'Integration Test - API Endpoint',
          type: 'integration',
          description: 'Test REST API endpoint with database',
          code: `@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class EntityControllerIntegrationTest {
    
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15");
    
    @Autowired
    private TestRestTemplate restTemplate;
    
    @Test
    void testCreateEntityEndpoint() {
        EntityRequest request = new EntityRequest("Test Entity");
        
        ResponseEntity<EntityResponse> response = restTemplate.postForEntity(
            "/api/entities",
            request,
            EntityResponse.class
        );
        
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody().getName()).isEqualTo("Test Entity");
    }
}`,
          language: 'java',
        },
        {
          name: 'Integration Test - Database',
          type: 'integration',
          description: 'Test database operations with Testcontainers',
          code: `@DataJpaTest
@Testcontainers
class EntityRepositoryIntegrationTest {
    
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15");
    
    @Autowired
    private EntityRepository repository;
    
    @Test
    void testSaveAndRetrieve() {
        Entity entity = new Entity("Test");
        Entity saved = repository.save(entity);
        
        Optional<Entity> found = repository.findById(saved.getId());
        
        assertThat(found).isPresent();
        assertThat(found.get().getName()).isEqualTo("Test");
    }
}`,
          language: 'java',
        },
      ],
    },
    deployment: {
      containerization: `FROM openjdk:17-slim
WORKDIR /app
COPY target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`,
      kubernetes_config: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: app-deployment
spec:
  replicas: 3
  selector:
    matchLabels:
      app: modernized-app
  template:
    metadata:
      labels:
        app: modernized-app
    spec:
      containers:
      - name: app
        image: your-registry/app:latest
        ports:
        - containerPort: 8080`,
      ci_cd_pipeline: `name: CI/CD Pipeline
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build
        run: mvn clean package
      - name: Deploy
        run: kubectl apply -f k8s/`,
      deployment_steps: [
        'Build Docker image',
        'Push to container registry',
        'Apply Kubernetes manifests',
        'Verify deployment',
        'Run smoke tests',
      ],
    },
    ica_compliance: {
      rules_applied: recommendations.components.flatMap(c => c.ica_rules),
      compliance_checklist: [
        // Architecture & Design
        {
          rule_id: 'arch-001',
          rule_name: 'Microservices Architecture',
          requirement: 'Implement loosely coupled microservices with clear boundaries',
          implementation_notes: 'Each service should have single responsibility, own database, and communicate via APIs',
          validation_method: 'Review service boundaries and dependencies in architecture diagram',
        },
        {
          rule_id: 'arch-002',
          rule_name: 'API-First Design',
          requirement: 'Design APIs before implementation using OpenAPI specification',
          implementation_notes: 'Create OpenAPI 3.0 specs for all services, use contract-first approach',
          validation_method: 'Verify OpenAPI specs exist and are validated',
        },
        {
          rule_id: 'arch-003',
          rule_name: 'Event-Driven Architecture',
          requirement: 'Use asynchronous messaging for inter-service communication',
          implementation_notes: 'Implement message queues (Kafka/RabbitMQ) for event publishing/subscribing',
          validation_method: 'Check message broker configuration and event schemas',
        },
        {
          rule_id: 'arch-004',
          rule_name: 'Database Per Service',
          requirement: 'Each microservice must have its own database',
          implementation_notes: 'No shared databases between services, use eventual consistency patterns',
          validation_method: 'Review database architecture and service data ownership',
        },
        
        // Security
        {
          rule_id: 'sec-001',
          rule_name: 'Authentication & Authorization',
          requirement: 'Implement OAuth2/JWT for authentication and RBAC for authorization',
          implementation_notes: 'Use industry-standard auth protocols, implement role-based access control',
          validation_method: 'Test authentication flows and verify role permissions',
        },
        {
          rule_id: 'sec-002',
          rule_name: 'Input Validation',
          requirement: 'Validate and sanitize all user inputs',
          implementation_notes: 'Use validation libraries, implement input sanitization at API gateway',
          validation_method: 'Perform security testing with invalid/malicious inputs',
        },
        {
          rule_id: 'sec-003',
          rule_name: 'Secrets Management',
          requirement: 'Never hardcode secrets, use secure secret management',
          implementation_notes: 'Use Kubernetes Secrets, AWS Secrets Manager, or HashiCorp Vault',
          validation_method: 'Scan codebase for hardcoded credentials',
        },
        {
          rule_id: 'sec-004',
          rule_name: 'Data Encryption',
          requirement: 'Encrypt sensitive data at rest and in transit',
          implementation_notes: 'Use TLS 1.3 for transit, AES-256 for data at rest',
          validation_method: 'Verify SSL/TLS certificates and database encryption',
        },
        {
          rule_id: 'sec-005',
          rule_name: 'API Rate Limiting',
          requirement: 'Implement rate limiting to prevent abuse',
          implementation_notes: 'Use Redis-backed rate limiter, configure per-endpoint limits',
          validation_method: 'Test rate limiting with load testing tools',
        },
        
        // Code Quality
        {
          rule_id: 'qual-001',
          rule_name: 'Code Coverage',
          requirement: 'Maintain minimum 80% unit test coverage',
          implementation_notes: 'Write comprehensive unit tests, use coverage tools (JaCoCo, Istanbul)',
          validation_method: 'Check coverage reports in CI/CD pipeline',
        },
        {
          rule_id: 'qual-002',
          rule_name: 'Code Style Standards',
          requirement: 'Follow consistent code style and formatting',
          implementation_notes: 'Use linters (ESLint, Checkstyle), configure pre-commit hooks',
          validation_method: 'Run linters in CI/CD, verify no style violations',
        },
        {
          rule_id: 'qual-003',
          rule_name: 'Error Handling',
          requirement: 'Implement comprehensive error handling and logging',
          implementation_notes: 'Use structured logging, implement global error handlers',
          validation_method: 'Review error handling patterns and log outputs',
        },
        {
          rule_id: 'qual-004',
          rule_name: 'Code Documentation',
          requirement: 'Document all public APIs and complex business logic',
          implementation_notes: 'Use JSDoc/JavaDoc, maintain README files, document architecture decisions',
          validation_method: 'Review documentation coverage and quality',
        },
        
        // Performance
        {
          rule_id: 'perf-001',
          rule_name: 'Database Query Optimization',
          requirement: 'Optimize database queries and use proper indexing',
          implementation_notes: 'Add indexes on frequently queried columns, use query explain plans',
          validation_method: 'Run performance profiling and analyze slow queries',
        },
        {
          rule_id: 'perf-002',
          rule_name: 'Caching Strategy',
          requirement: 'Implement caching for frequently accessed data',
          implementation_notes: 'Use Redis for distributed caching, implement cache invalidation',
          validation_method: 'Monitor cache hit rates and response times',
        },
        {
          rule_id: 'perf-003',
          rule_name: 'Async Operations',
          requirement: 'Use asynchronous processing for long-running operations',
          implementation_notes: 'Implement async/await patterns, use message queues for background jobs',
          validation_method: 'Verify non-blocking operations and response times',
        },
        {
          rule_id: 'perf-004',
          rule_name: 'Connection Pooling',
          requirement: 'Use connection pooling for database and external services',
          implementation_notes: 'Configure HikariCP for JDBC, implement HTTP client pooling',
          validation_method: 'Monitor connection pool metrics',
        },
        
        // Deployment & Operations
        {
          rule_id: 'ops-001',
          rule_name: 'Containerization',
          requirement: 'Package all services as Docker containers',
          implementation_notes: 'Create optimized Dockerfiles, use multi-stage builds',
          validation_method: 'Verify Docker images build successfully and run correctly',
        },
        {
          rule_id: 'ops-002',
          rule_name: 'Kubernetes Deployment',
          requirement: 'Deploy services on Kubernetes with proper resource limits',
          implementation_notes: 'Define resource requests/limits, implement health checks',
          validation_method: 'Verify K8s deployments and resource utilization',
        },
        {
          rule_id: 'ops-003',
          rule_name: 'CI/CD Pipeline',
          requirement: 'Implement automated CI/CD pipeline',
          implementation_notes: 'Use GitHub Actions/Jenkins, automate testing and deployment',
          validation_method: 'Verify pipeline runs successfully on every commit',
        },
        {
          rule_id: 'ops-004',
          rule_name: 'Blue-Green Deployment',
          requirement: 'Implement zero-downtime deployment strategy',
          implementation_notes: 'Use blue-green or canary deployment patterns',
          validation_method: 'Test deployment rollback procedures',
        },
        
        // Monitoring & Observability
        {
          rule_id: 'mon-001',
          rule_name: 'Application Metrics',
          requirement: 'Expose application metrics for monitoring',
          implementation_notes: 'Use Prometheus metrics, implement custom business metrics',
          validation_method: 'Verify metrics are collected and visualized',
        },
        {
          rule_id: 'mon-002',
          rule_name: 'Distributed Tracing',
          requirement: 'Implement distributed tracing across services',
          implementation_notes: 'Use Jaeger or Zipkin, propagate trace context',
          validation_method: 'Verify end-to-end request tracing',
        },
        {
          rule_id: 'mon-003',
          rule_name: 'Centralized Logging',
          requirement: 'Aggregate logs from all services',
          implementation_notes: 'Use ELK stack or cloud logging service, implement structured logging',
          validation_method: 'Verify logs are searchable and queryable',
        },
        {
          rule_id: 'mon-004',
          rule_name: 'Health Checks',
          requirement: 'Implement liveness and readiness probes',
          implementation_notes: 'Create /health and /ready endpoints, check dependencies',
          validation_method: 'Test health check endpoints and K8s probe configuration',
        },
        {
          rule_id: 'mon-005',
          rule_name: 'Alerting Rules',
          requirement: 'Configure alerts for critical issues',
          implementation_notes: 'Set up alerts for errors, high latency, resource exhaustion',
          validation_method: 'Test alert triggers and notification delivery',
        },
        
        // Data Management
        {
          rule_id: 'data-001',
          rule_name: 'Backup & Recovery',
          requirement: 'Implement automated backup and recovery procedures',
          implementation_notes: 'Schedule regular backups, test recovery procedures',
          validation_method: 'Perform disaster recovery drills',
        },
        {
          rule_id: 'data-002',
          rule_name: 'Data Migration Strategy',
          requirement: 'Plan and execute safe data migration from legacy systems',
          implementation_notes: 'Use incremental migration, implement data validation',
          validation_method: 'Verify data integrity after migration',
        },
        {
          rule_id: 'data-003',
          rule_name: 'GDPR Compliance',
          requirement: 'Implement data privacy and protection measures',
          implementation_notes: 'Support data deletion, implement consent management',
          validation_method: 'Audit data handling practices',
        },
      ],
      validation_criteria: [
        'All components deployed successfully to production',
        'APIs responding with <200ms latency',
        'Database migrations applied without errors',
        'Unit tests passing with >80% coverage',
        'Integration tests passing',
        'Security scan shows no critical vulnerabilities',
        'Performance tests meet SLA requirements',
        'Monitoring and alerting configured',
        'Documentation complete and up-to-date',
        'Disaster recovery procedures tested',
      ],
    },
  };
}

// Made with Bob
