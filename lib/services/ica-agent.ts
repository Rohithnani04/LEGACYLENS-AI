/**
 * ICA Agent API Client
 *
 * This module provides a client for interacting with the ICA Agent API.
 * Key features:
 * - Handles BOTH analysis AND chat (single API, as per AGENTS.md)
 * - Automatic retry with exponential backoff
 * - ICA Context Studio integration (automatic)
 *
 * API Format:
 * - Uses x-api-key header authentication
 * - Endpoint: https://langflow.servicesessentials.ibm.com/api/v1/run/{agent_id}?stream=false
 * - Payload: { output_type, input_type, input_value }
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  ICAAgentConfig,
  ICAAnalysisRequest,
  ICAAnalysisResponse,
  ICAChatRequest,
  ICAChatResponse,
  ICAAgentError,
} from '@/lib/types/ica-agent';

export class ICAAgentClient {
  private config: ICAAgentConfig;
  private apiUrl: string;

  constructor(config: ICAAgentConfig) {
    this.config = config;
    // Use the full URL directly from config (no baseURL, no agentId construction)
    this.apiUrl = config.apiUrl;
  }

  /**
   * Submit code for analysis
   * ICA Agent automatically queries ICA Context Studio during analysis
   */
  async analyzeCode(request: ICAAnalysisRequest): Promise<ICAAnalysisResponse | string> {
    console.log('🚀 [ICA Agent] Starting code analysis...');
    console.log('📁 [ICA Agent] Project ID:', request.projectId);
    console.log('📄 [ICA Agent] Number of files:', request.files.length);
    console.log('🔧 [ICA Agent] Preparing API request payload...');
    
    // For single file analysis, create a simple description request
    if (request.files.length === 1) {
      const file = request.files[0];
      const analysisMessage = `Analyze this ${file.type} file and provide a concise description of what it does, its purpose, and key functionality.

File: ${file.filename}
Type: ${file.type}

Content:
${file.content}

Provide a clear, concise description (2-3 sentences) of this file's purpose and functionality.`;

      // Create payload with session_id (matching Python implementation)
      const crypto = require('crypto');
      const payload: any = {
        output_type: 'chat',
        input_type: 'chat',
        input_value: analysisMessage,
      };
      // Use provided session_id or generate new one
      payload.session_id = request.sessionId || crypto.randomUUID();
      console.log(`🔑 [ICA Agent] Session ID: ${payload.session_id}${request.sessionId ? ' (reused)' : ' (new)'}`);

      // Use the full URL directly from config (matching Python implementation)
      const fullUrl = this.apiUrl;
      
      console.log('📋 [ICA Agent] Request Details:');
      console.log('   - Full URL:', fullUrl);
      console.log('   - Method: POST');
      console.log('   - File:', file.filename);
      console.log('   - Session ID:', payload.session_id);
      console.log('   - API Key:', this.config.apiKey ? '***' + this.config.apiKey.slice(-4) : 'NOT SET');
      console.log('📦 [ICA Agent] Payload:', JSON.stringify(payload, null, 2));

      console.log('📤 [ICA Agent] Sending request to:', fullUrl);
      const response = await this.retryRequest<any>(
        async () => {
          // Use axios directly with full URL (matching Python requests.post)
          const result = await axios.post<any>(
            fullUrl,
            payload,
            {
              headers: {
                'x-api-key': this.config.apiKey,
                'Content-Type': 'application/json',
              },
              timeout: this.config.timeout,
            }
          );
          
          console.log('✅ [ICA Agent] API Response received!');
          console.log('📊 [ICA Agent] Response Status:', result.status);
          console.log('📊 [ICA Agent] Response Data:', JSON.stringify(result.data, null, 2));
          return result.data;
        }
      );

      // Extract text from the response using the same logic as Python
      // Path: response.outputs[0].outputs[0].results.message
      let extractedText = '';
      try {
        console.log('🔍 [ICA Agent] Attempting to extract text from response...');
        console.log('🔍 [ICA Agent] Response type:', typeof response);
        console.log('🔍 [ICA Agent] Response keys:', Object.keys(response || {}));
        console.log('🔍 [ICA Agent] Has outputs?', 'outputs' in (response || {}));
        
        // Check if response has the expected nested structure
        if (response.outputs &&
            Array.isArray(response.outputs) &&
            response.outputs.length > 0) {
          
          console.log('✅ [ICA Agent] response.outputs exists, length:', response.outputs.length);
          const outputs = response.outputs[0];
          console.log('🔍 [ICA Agent] outputs[0] keys:', Object.keys(outputs || {}));
          console.log('🔍 [ICA Agent] outputs[0].outputs exists?', 'outputs' in (outputs || {}));
          console.log('🔍 [ICA Agent] outputs[0].outputs is array?', Array.isArray(outputs?.outputs));
          console.log('🔍 [ICA Agent] outputs[0].outputs length:', outputs?.outputs?.length || 0);
          
          if (outputs.outputs &&
              Array.isArray(outputs.outputs) &&
              outputs.outputs.length > 0) {
            
            console.log('✅ [ICA Agent] outputs[0].outputs exists, length:', outputs.outputs.length);
            const messageData = outputs.outputs[0].results.message;
            
            console.log('\n' + '='.repeat(80));
            console.log('AI RESPONSE');
            console.log('='.repeat(80));
            console.log(`\nSession ID: ${messageData.session_id}`);
            console.log(`Timestamp: ${messageData.data?.timestamp || messageData.timestamp}`);
            
            // Extract text - handle both direct .text and nested .data.text structures
            let text = messageData.data?.text || messageData.text;
            
            if (!text) {
              console.error('❌ [ICA Agent] No text found in message data');
              console.error('❌ [ICA Agent] messageData structure:', JSON.stringify(messageData, null, 2));
              extractedText = 'Error: No text content in response';
            } else {
              // Replace problematic Unicode characters
              text = text.replace(/\u2011/g, '-');   // non-breaking hyphen
              text = text.replace(/\u2013/g, '-');   // en dash
              text = text.replace(/\u2014/g, '--');  // em dash
              
              extractedText = text.trim();
            }
            
            console.log(`\n${extractedText}`);
            console.log('\n' + '='.repeat(80));
          } else {
            console.error('❌ [ICA Agent] outputs.outputs is empty (length: 0)');
            console.error('❌ [ICA Agent] Full outputs[0] structure:', JSON.stringify(outputs, null, 2));
            console.error('❌ [ICA Agent] Full response structure:', JSON.stringify(response, null, 2));
            
            // Check if there's an error message in the response
            if (outputs.inputs) {
              console.error('❌ [ICA Agent] Request inputs:', JSON.stringify(outputs.inputs, null, 2));
            }
            
            extractedText = 'Error: API returned empty outputs array. The request may have failed or is still processing.';
          }
        } else {
          console.error('❌ [ICA Agent] response.outputs is empty or missing');
          console.error('❌ [ICA Agent] Response structure:', JSON.stringify(response, null, 2));
          extractedText = 'Error: Invalid response structure - response.outputs is empty';
        }
      } catch (error: any) {
        console.error(`❌ [ICA Agent] Error extracting message from response: ${error.message}`);
        console.error('❌ [ICA Agent] Response:', JSON.stringify(response, null, 2));
        extractedText = 'Error: Failed to parse API response - ' + String(error);
      }

      console.log('🎉 [ICA Agent] Analysis complete!');
      return extractedText;
    }

    // For multiple files (legacy support), use original format
    const fileTypeCounts = request.files.reduce((acc, file) => {
      acc[file.type] = (acc[file.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const filesSummary = Object.entries(fileTypeCounts)
      .map(([type, count]) => `${count} ${type} files`)
      .join(', ');

    const filesContent = request.files.map((file, index) => {
      return `\n--- File ${index + 1}: ${file.filename} (${file.type}) ---\n${file.content}\n`;
    }).join('\n');

    const analysisMessage = `Analyze this mainframe codebase with ${request.files.length} files (${filesSummary}). Provide code structure analysis, technical debt assessment, dependency mapping, and modernization recommendations.

FILES:
${filesContent}`;

    const crypto = require('crypto');
    const payload: any = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: analysisMessage,
    };
    // Use provided session_id or generate new one
    payload.session_id = request.sessionId || crypto.randomUUID();
    console.log(`🔑 [ICA Agent] Session ID: ${payload.session_id}${request.sessionId ? ' (reused)' : ' (new)'}`);

    const fullUrl = this.apiUrl;
    
    console.log('📋 [ICA Agent] Request Details:');
    console.log('   - Full URL:', fullUrl);
    console.log('   - Method: POST');
    console.log('   - Session ID:', payload.session_id);
    console.log('📦 [ICA Agent] Full Payload:', JSON.stringify(payload, null, 2));

    // Call ICA Agent API with retry logic
    console.log('📤 [ICA Agent] Sending request to:', fullUrl);
    const response = await this.retryRequest<ICAAnalysisResponse>(
      async () => {
        const result = await axios.post<ICAAnalysisResponse>(
          fullUrl,
          payload,
          {
            headers: {
              'x-api-key': this.config.apiKey,
              'Content-Type': 'application/json',
            },
            timeout: this.config.timeout,
          }
        );
        
        console.log('✅ [ICA Agent] API Response received!');
        console.log('📊 [ICA Agent] Response Status:', result.status);
        console.log('📊 [ICA Agent] Response Data:', JSON.stringify(result.data, null, 2));
        return result.data;
      }
    );

    console.log('🎉 [ICA Agent] Analysis complete!');
    return response;
  }

  /**
   * Generate detailed markdown documentation for a single file with embedded Mermaid diagram
   */
  async generateDetailedMarkdown(file: {
    filename: string;
    content: string;
    type: string;
    linesOfCode?: number;
  }): Promise<string> {
    console.log('📝 [ICA Agent] Generating detailed markdown documentation with Mermaid diagram...');
    console.log('📄 [ICA Agent] File:', file.filename);
    
    const detailedAnalysisMessage = `Analyze this ${file.type} file and generate comprehensive markdown documentation.

File: ${file.filename}
Type: ${file.type}
Lines of Code: ${file.linesOfCode || 'Unknown'}

Content:
${file.content}

Generate a detailed markdown document with the following structure:

# ${file.filename} - Technical Documentation

## Overview
Provide a comprehensive overview of this file's purpose and role in the system. Include:
- What this file does
- Its role in the overall system
- Key responsibilities
- When and how it's used

${file.type === 'COPYBOOK' ? `
## Data Structure

IMPORTANT: For COPYBOOK files, create a detailed table of fields instead of an architecture diagram.

Create a markdown table with these columns:
| Field Name | Level | Type | Length | Description | Usage |

Include:
- All field definitions with their COBOL levels (01, 05, 10, etc.)
- Data types (PIC X, PIC 9, COMP-3, etc.)
- Field lengths and decimal positions
- Clear description of what each field contains
- How the field is used in the system

Example table format:
| Field Name | Level | Type | Length | Description | Usage |
|------------|-------|------|--------|-------------|-------|
| CUSTOMER-RECORD | 01 | Group | - | Main customer record structure | Container for all customer data |
| CUST-ID | 05 | PIC 9 | 10 | Customer identification number | Unique identifier |
| CUST-NAME | 05 | PIC X | 50 | Customer full name | Display and reporting |
| CUST-BALANCE | 05 | PIC S9(7)V99 COMP-3 | 5 bytes | Account balance | Financial calculations |

Make sure to:
- Include ALL fields from the copybook
- Show the hierarchical structure with level numbers
- Explain COMP-3, COMP, and other special formats
- Note any REDEFINES or OCCURS clauses
- Explain the purpose of each field group
` : `
## Architecture Diagram

CRITICAL: For executable code (COBOL, JCL, SAS, PROC), create a UNIQUE Mermaid diagram based on THIS SPECIFIC FILE'S actual content. DO NOT use the generic template below - it is ONLY a format example.

ANALYZE THE FILE CONTENT and create a diagram showing:
- The ACTUAL entry points in THIS file
- The ACTUAL processing steps in THIS file
- The ACTUAL data flow in THIS file
- The ACTUAL functions/procedures in THIS file
- The ACTUAL error handling in THIS file
`}

FORMAT EXAMPLE ONLY (DO NOT COPY THIS - CREATE YOUR OWN):

\`\`\`mermaid
graph TD
    A[Actual Entry Point Name] --> B{Actual Decision Point}
    B -->|Actual Path 1| C[Actual Process Name]
    B -->|Actual Path 2| D[Actual Error Handler]
    C --> E[Actual Data Operation]
    C --> F[Actual Business Rule]
    E --> G[Actual Output]
    F --> G
    
    style A fill:#e0f2fe
    style G fill:#dcfce7
    style D fill:#fee2e2
\`\`\`

CRITICAL SYNTAX RULES for Mermaid:

**Node Labels:**
- DO NOT use parentheses in node labels
- DO NOT use forward slashes in node labels
- DO NOT use backslashes in node labels
- DO NOT use angle brackets in node labels
- DO NOT use special characters like @, #, $, %, &, *, etc.
- ONLY use: letters, numbers, spaces, hyphens, colons, commas, and periods
- Use spaces instead of slashes (e.g., "LASTCC or MAXCC" not "LASTCC/MAXCC")

**Arrows (CRITICAL):**
- ONLY use: --> (forward arrow) or <--> (bidirectional arrow)
- DO NOT use backwards arrows like <-- followed by text
- DO NOT put spaces in arrows
- Edge labels go on the arrow using pipe symbols: A -->|label text| B
- DO NOT write standalone backwards arrows

**GOOD Arrow Examples:**
- A --> B (simple forward arrow)
- A -->|processes| B (arrow with label)
- A <--> B (bidirectional arrow)
- A -->|Valid| C (decision branch)

**BAD Arrow Examples (DO NOT USE):**
- A <-- B (wrong direction)
- A <-- text (invalid syntax)
- A -- > B (space in arrow)
- O4[TXN LOG FILE] <-- R (this exact pattern breaks Mermaid)

**GOOD Node Examples:**
- A[REPRO success check]
- B[Sequential STEP010 to STEP070]
- C[Claims Enrollment Billing Provider]
- D[TXN LOG FILE]

**BAD Node Examples (DO NOT USE):**
- A[REPRO success? (LASTCC/MAXCC)] (has parentheses and slash)
- B[Sequential STEP010-STEP070 newline Processing] (has backslash-n)
- C[Input/Output Processing] (has forward slash)
- D[TXN LOG FILE] <-- R (invalid arrow after node)

The diagram should show:
- Main entry points and inputs
- Key processing steps and decision points
- Data flow between components
- External dependencies (files, databases)
- Output and results
- Error handling paths

Use descriptive node labels based on actual code content. Use colors:
- Blue (#e0f2fe) for inputs
- Green (#dcfce7) for outputs/success
- Red (#fee2e2) for errors
- Default for processing steps

## Key Functionality
List and explain the main functions, procedures, or sections in this file.

## Data Structures
Document any data structures, variables, or file layouts used.

## Dependencies
List files this program calls, includes, or depends on.

## Business Logic
Explain the business rules and logic implemented in this file.

## Technical Details
- **Complexity Score:** [Provide a numeric score from 1-50 based on code complexity, cyclomatic complexity, nesting depth, and maintainability. Format: "Complexity: 15"]
- **Complexity Level:** [low/medium/high/very high]
- **Maintainability:** [Assessment]
- **Modernization Priority:** [High/Medium/Low]

IMPORTANT: The Complexity Score must be a number between 1-50. Consider:
- Lines of code (1 point per 50 lines)
- Cyclomatic complexity (nested IFs, loops)
- Number of procedures/functions
- Data structure complexity
- External dependencies

## Modernization Recommendations
Specific recommendations for modernizing this particular file.

## Code Snippets
Include important code sections with explanations (use code blocks).

---
*Generated by LegacyLens AI - ICA Agent Analysis*`;

    const crypto = require('crypto');
    const payload: any = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: detailedAnalysisMessage,
      session_id: crypto.randomUUID(),
    };

    console.log('📤 [ICA Agent] Sending detailed markdown request...');
    const response = await this.retryRequest<any>(
      async () => {
        const result = await axios.post<any>(
          this.apiUrl,
          payload,
          {
            headers: {
              'x-api-key': this.config.apiKey,
              'Content-Type': 'application/json',
            },
            timeout: this.config.timeout,
          }
        );
        return result.data;
      }
    );

    // Extract text from response
    let extractedText = '';
    try {
      if (response.outputs &&
          Array.isArray(response.outputs) &&
          response.outputs.length > 0) {
        const outputs = response.outputs[0];
        if (outputs.outputs &&
            Array.isArray(outputs.outputs) &&
            outputs.outputs.length > 0) {
          const messageData = outputs.outputs[0].results.message;
          let text = messageData.data?.text || messageData.text;
          
          if (text) {
            // Replace problematic Unicode characters
            text = text.replace(/\u2011/g, '-');
            text = text.replace(/\u2013/g, '-');
            text = text.replace(/\u2014/g, '--');
            extractedText = text.trim();
          } else {
            extractedText = '# Documentation Not Available\n\nFailed to generate detailed documentation for this file.';
          }
        }
      }
    } catch (error: any) {
      console.error('❌ [ICA Agent] Error extracting markdown:', error.message);
      extractedText = '# Documentation Error\n\nAn error occurred while generating documentation.';
    }

    console.log('✅ [ICA Agent] Detailed markdown generated!');
    return extractedText;
  }

  /**
   * Generate comprehensive project-level documentation with embedded Mermaid diagram
   * This is called AFTER all individual files have been analyzed
   */
  async generateProjectDocumentation(request: {
    projectId: string;
    projectName: string;
    files: Array<{
      filename: string;
      type: string;
      linesOfCode: number;
      complexity: number;
      description: string;
    }>;
    totalFiles: number;
    totalLinesOfCode: number;
    analysisResults: {
      recommendations?: any;
      technicalDebt?: any;
      dependencies?: any;
    };
  }): Promise<string> {
    console.log('📚 [ICA Agent] Generating comprehensive project documentation with Mermaid diagram...');
    console.log('📁 [ICA Agent] Project:', request.projectName);
    console.log('📄 [ICA Agent] Total Files:', request.totalFiles);
    console.log('📊 [ICA Agent] Total LOC:', request.totalLinesOfCode);

    const projectSummary = `
Project: ${request.projectName}
Total Files: ${request.totalFiles}
Total Lines of Code: ${request.totalLinesOfCode}

File Inventory:
${request.files.map(f => `- ${f.filename} (${f.type}, ${f.linesOfCode} LOC, Complexity: ${f.complexity})`).join('\n')}

File Descriptions:
${request.files.map(f => `\n### ${f.filename}\n${f.description}`).join('\n')}
`;

    const documentationPrompt = `Generate a comprehensive technical documentation for this legacy mainframe project with an embedded Mermaid system architecture diagram.

${projectSummary}

Create a detailed markdown document with the following structure:

# ${request.projectName} - Project Documentation

## Executive Summary
Provide a high-level overview of the project, its purpose, and business value. Include:
- What the system does
- Business domain and purpose
- Key capabilities
- Target users

## Project Overview
- **Project Name:** ${request.projectName}
- **Total Files:** ${request.totalFiles}
- **Total Lines of Code:** ${request.totalLinesOfCode}
- **Primary Technologies:** [List based on file types]
- **Analysis Date:** ${new Date().toISOString().split('T')[0]}

Describe the overall system purpose, scope, and key characteristics.

## System Architecture

CRITICAL: You MUST create a UNIQUE diagram based on THIS PROJECT'S actual components and architecture. DO NOT use the generic template below - it is ONLY a format example.

DIAGRAM REQUIREMENTS:
- **LAYOUT**: Use "graph TB" (top-to-bottom) for VERTICAL layout - NEVER use "graph LR" (horizontal)
- **SIMPLICITY**: Show 6-10 key components that give a clear overview of how the system works
- **BALANCE**: Not too simple (must show key flows), not too complex (avoid overwhelming detail)
- **SUBGRAPHS**: Use 2-3 subgraphs maximum to group related components
- **LABELS**: Use SHORT, CLEAR labels (2-4 words max per node)
- **CONNECTORS**: Use brief edge labels (1-3 words) or no labels if flow is obvious

LABEL GUIDELINES:
- ✅ GOOD: "User Interface", "Process Claims", "Customer DB", "API Gateway"
- ❌ BAD: "User Interface for Customer Service Representatives", "Process and Validate Insurance Claims"
- ✅ GOOD edge labels: "submits", "validates", "stores", "queries"
- ❌ BAD edge labels: "submits transaction for processing", "validates and transforms data"

ANALYZE THE PROJECT FILES and create a CLEAR, VERTICAL diagram showing:
- The ACTUAL system layers in THIS project (3-4 layers: UI, Processing, Data, Integration)
- The ACTUAL key components that explain how the system works
- The ACTUAL data flow between major components
- The ACTUAL integration points with external systems
- Focus on UNDERSTANDING, not exhaustive detail

Use the file inventory provided above to identify real components, not generic placeholders.

FORMAT EXAMPLE ONLY (DO NOT COPY THIS - CREATE YOUR OWN BASED ON ACTUAL FILES):

\`\`\`mermaid
graph TB
    subgraph "Actual Layer Name from Files"
        A[Actual Component from Files]
        B[Another Actual Component]
    end
    
    subgraph "Actual Processing Layer"
        C[Actual Program Names]
        D[Actual Job Names]
    end
    
    subgraph "Actual Data Layer"
        F[(Actual File Names)]
        G[(Actual Database Names)]
    end
    
    A --> C
    B --> C
    C --> F
    D --> F
    
    style A fill:#e0f2fe
    style B fill:#e0f2fe
    style F fill:#fef3c7
    style G fill:#fef3c7
\`\`\`

CRITICAL SYNTAX RULES for Mermaid:

**Node Labels:**
- DO NOT use parentheses in node labels
- DO NOT use forward slashes in node labels
- DO NOT use backslashes in node labels
- DO NOT use angle brackets in node labels
- DO NOT use special characters like @, #, $, %, &, *, etc.
- ONLY use: letters, numbers, spaces, hyphens, colons, commas, and periods
- Use spaces instead of slashes (e.g., "Database Files" not "Database/Files")
- Use "or" or "and" instead of symbols (e.g., "APIs and Services" not "APIs/Services")

**Arrows (CRITICAL):**
- ONLY use: --> (forward arrow) or <--> (bidirectional arrow)
- DO NOT use backwards arrows like <-- followed by text
- DO NOT put spaces in arrows
- Edge labels go on the arrow using pipe symbols: A -->|label text| B

**GOOD examples:**
- A[Transaction Processing Layer]
- B[Claims and Enrollment System]
- C[Database Files Storage]
- A --> B (simple arrow)
- A -->|processes| B (arrow with label)

**BAD examples (DO NOT USE):**
- A[Transaction/Processing Layer] (has forward slash)
- B[Claims (Enrollment) System] (has parentheses)
- C[Database newline Files] (has backslash-n)
- D[TXN LOG] <-- R (invalid backwards arrow)

The diagram should show:
- Major system components and layers
- Component relationships and data flow
- Integration points with external systems
- Data storage and persistence
- User interaction points

Use descriptive labels based on actual project components. Use colors:
- Blue (#e0f2fe) for user interfaces
- Yellow (#fef3c7) for data storage
- Purple (#ddd6fe) for external integrations
- Default for processing layers

Describe the overall system architecture, major components, and how they interact.

## Technology Stack
Detail the technologies used:
- **Languages:** COBOL, JCL, SAS, etc.
- **Data Storage:** Files, databases, etc.
- **Processing Patterns:** Batch, online, etc.

## File Inventory
Provide a categorized list of all files with their purposes:

### COBOL Programs
[List and describe COBOL programs]

### JCL Jobs
[List and describe JCL jobs]

### Copybooks
[List and describe copybooks]

### Data Files
[List and describe data files]

### Other Files
[List other file types]

## Key Components & Relationships
Identify the most critical components and their dependencies:
- Core business logic programs
- Shared utilities and copybooks
- Data flow between components
- Integration points

## Data Flow Analysis
Describe how data flows through the system:
- Input sources
- Processing stages
- Output destinations
- Data transformations

## Business Logic Summary
Summarize the key business rules and logic implemented:
- Core business processes
- Calculation logic
- Validation rules
- Business constraints

## Technical Debt Assessment
Analyze technical debt and code quality:
- Code complexity hotspots
- Maintainability concerns
- Documentation gaps
- Deprecated patterns

## Modernization Roadmap
Provide recommendations for modernization:
- Priority components for modernization
- Suggested target architecture
- Migration strategy
- Risk mitigation approaches

## Risk Analysis
Identify potential risks:
- High-complexity components
- Critical dependencies
- Single points of failure
- Knowledge gaps

## Compliance & Security
Address compliance and security considerations:
- Data privacy concerns
- Audit requirements
- Security vulnerabilities
- Regulatory compliance

## Dependencies & Integration Points
Document external dependencies:
- External systems
- Shared resources
- API integrations
- Database connections

## Performance Considerations
Analyze performance characteristics:
- Resource-intensive operations
- Batch processing windows
- Scalability concerns
- Optimization opportunities

## Maintenance & Support
Provide guidance for ongoing maintenance:
- Critical knowledge areas
- Common maintenance tasks
- Troubleshooting guides
- Support contacts

## Appendix
### File Statistics

Use this exact table with the provided complexity scores:

| File | Type | LOC | Complexity | Notes |
|------|------|-----|------------|-------|
${request.files.map(f => `| ${f.filename} | ${f.type} | ${f.linesOfCode} | ${f.complexity} | ${f.description.split('\n')[0].substring(0, 50)}... |`).join('\n')}

IMPORTANT: Use the exact complexity scores provided in the table above. Do not recalculate or estimate different values.

### Glossary
[Define technical terms and acronyms used in this project]

---
*Generated by LegacyLens AI - ICA Agent Analysis*
*Analysis Date: ${new Date().toISOString()}*
`;

    const crypto = require('crypto');
    const payload: any = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: documentationPrompt,
      session_id: crypto.randomUUID(),
    };

    console.log('📤 [ICA Agent] Sending project documentation request...');
    const response = await this.retryRequest<any>(
      async () => {
        const result = await axios.post<any>(
          this.apiUrl,
          payload,
          {
            headers: {
              'x-api-key': this.config.apiKey,
              'Content-Type': 'application/json',
            },
            timeout: this.config.timeout,
          }
        );
        return result.data;
      }
    );

    // Extract text from response
    let extractedText = '';
    try {
      if (response.outputs &&
          Array.isArray(response.outputs) &&
          response.outputs.length > 0) {
        const outputs = response.outputs[0];
        if (outputs.outputs &&
            Array.isArray(outputs.outputs) &&
            outputs.outputs.length > 0) {
          const messageData = outputs.outputs[0].results.message;
          let text = messageData.data?.text || messageData.text;
          
          if (text) {
            // Replace problematic Unicode characters
            text = text.replace(/\u2011/g, '-');
            text = text.replace(/\u2013/g, '-');
            text = text.replace(/\u2014/g, '--');
            extractedText = text.trim();
          } else {
            extractedText = `# ${request.projectName} - Project Documentation\n\n## Error\n\nFailed to generate project documentation.`;
          }
        }
      }
    } catch (error: any) {
      console.error('❌ [ICA Agent] Error extracting project documentation:', error.message);
      extractedText = `# ${request.projectName} - Project Documentation\n\n## Error\n\nAn error occurred while generating project documentation.`;
    }

    console.log('✅ [ICA Agent] Project documentation generated!');
    console.log(`📊 [ICA Agent] Documentation length: ${extractedText.length} characters`);
    return extractedText;
  }

  /**
   * Get analysis status
   */
  async getAnalysisStatus(analysisId: string): Promise<ICAAnalysisResponse> {
    console.log(`🔍 [ICA Agent] Fetching analysis status: ${analysisId}`);
    
    const crypto = require('crypto');
    const payload: any = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: `Get status for analysis: ${analysisId}`,
    };
    payload.session_id = crypto.randomUUID();
    
    const fullUrl = this.apiUrl;
    console.log('📤 [ICA Agent] POST', fullUrl);
    console.log('📦 [ICA Agent] Payload:', JSON.stringify(payload, null, 2));
    
    const response = await axios.post<ICAAnalysisResponse>(
      fullUrl,
      payload,
      {
        headers: {
          'x-api-key': this.config.apiKey,
          'Content-Type': 'application/json',
        },
        timeout: this.config.timeout,
      }
    );
    
    console.log('✅ [ICA Agent] Status Response:', JSON.stringify(response.data, null, 2));
    return response.data;
  }

  /**
   * Chat with ICA Agent about analysis results
   * ICA Agent has automatic context from previous analysis
   */
  async chat(request: ICAChatRequest): Promise<ICAChatResponse> {
    console.log('💬 [ICA Agent] Starting chat request...');
    console.log('📝 [ICA Agent] User message:', request.message);
    console.log('🔧 [ICA Agent] Preparing chat payload...');
    
    const crypto = require('crypto');
    const payload: any = {
      output_type: 'chat',
      input_type: 'chat',
      input_value: request.message,
    };
    payload.session_id = crypto.randomUUID();

    const fullUrl = this.apiUrl;
    console.log('📤 [ICA Agent] POST', fullUrl);
    console.log('📦 [ICA Agent] Payload:', JSON.stringify(payload, null, 2));
    
    const response = await axios.post<ICAChatResponse>(
      fullUrl,
      payload,
      {
        headers: {
          'x-api-key': this.config.apiKey,
          'Content-Type': 'application/json',
        },
        timeout: this.config.timeout,
      }
    );

    console.log('✅ [ICA Agent] Chat Response:', JSON.stringify(response.data, null, 2));
    console.log('🎉 [ICA Agent] Chat complete!');
    return response.data;
  }

  /**
   * Retry request with exponential backoff
   */
  private async retryRequest<T>(
    requestFn: () => Promise<T>
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        console.log(`🔄 [ICA Agent] Attempt ${attempt}/${this.config.maxRetries}`);
        const result = await requestFn();
        console.log(`✅ [ICA Agent] Attempt ${attempt} succeeded!`);
        return result;
      } catch (error: any) {
        lastError = error;
        console.error(`❌ [ICA Agent] Attempt ${attempt} failed:`, error.message);
        console.error(`❌ [ICA Agent] Error details:`, error);

        // Don't retry on client errors (4xx)
        if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
          console.error(`🚫 [ICA Agent] Client error (${error.statusCode}), not retrying`);
          throw error;
        }

        if (attempt < this.config.maxRetries) {
          // Exponential backoff: 2^attempt * 1000ms
          const delay = Math.pow(2, attempt) * 1000;
          console.log(`⏳ [ICA Agent] Waiting ${delay}ms before retry...`);
          await this.sleep(delay);
        }
      }
    }

    console.error(`💥 [ICA Agent] All ${this.config.maxRetries} attempts failed!`);
    throw new Error(
      `ICA Agent API failed after ${this.config.maxRetries} attempts: ${lastError?.message}`
    );
  }

  /**
   * Handle API errors
   */
  private handleError(error: AxiosError): Promise<never> {
    const icaError: ICAAgentError = {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message,
      statusCode: error.response?.status || 500,
      details: error.response?.data,
      retryable: this.isRetryableError(error),
    };

    console.error('❌ [ICA Agent] API Error:', JSON.stringify(icaError, null, 2));
    console.error('❌ [ICA Agent] Full error details:', error);
    return Promise.reject(icaError);
  }

  /**
   * Check if error is retryable
   */
  private isRetryableError(error: AxiosError): boolean {
    // Network errors are retryable
    if (!error.response) return true;

    // 5xx server errors are retryable
    if (error.response.status >= 500) return true;

    // 429 rate limit is retryable
    if (error.response.status === 429) return true;

    // 4xx client errors are not retryable
    return false;
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const crypto = require('crypto');
      const payload: any = {
        output_type: 'chat',
        input_type: 'chat',
        input_value: 'ping',
      };
      payload.session_id = crypto.randomUUID();
      
      await axios.post(
        this.apiUrl,
        payload,
        {
          headers: {
            'x-api-key': this.config.apiKey,
            'Content-Type': 'application/json',
          },
          timeout: this.config.timeout,
        }
      );
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Create singleton ICA Agent client instance
 */
function createICAAgentClient(): ICAAgentClient {
  const config: ICAAgentConfig = {
    // Use the full URL directly from env (including agent ID and stream parameter)
    // Example: https://langflow.servicesessentials.ibm.com/api/v1/run/eeaa6549-e2d4-495f-8696-ce041b7e8487?stream=false
    apiUrl: process.env.ICA_AGENT_API_URL || '',
    apiKey: process.env.ICA_AGENT_API_KEY || '',
    timeout: 300000, // 5 minutes
    maxRetries: 3,
  };

  if (!config.apiKey) {
    console.warn('⚠️ ICA_AGENT_API_KEY not set - API calls will fail');
  }

  if (!config.apiUrl) {
    console.warn('⚠️ ICA_AGENT_API_URL not set - API calls will fail');
    console.warn('⚠️ Expected format: https://langflow.servicesessentials.ibm.com/api/v1/run/{agent-id}?stream=false');
  }

  return new ICAAgentClient(config);
}

// Export singleton instance
export const icaAgentClient = createICAAgentClient();

/**
 * Utility function to validate ICA Agent configuration
 */
export function validateICAAgentConfig(): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!process.env.ICA_AGENT_API_URL) {
    errors.push('ICA_AGENT_API_URL environment variable is not set');
  }

  if (!process.env.ICA_AGENT_API_KEY) {
    errors.push('ICA_AGENT_API_KEY environment variable is not set');
  }

  if (!process.env.ICA_AGENT_ID) {
    errors.push('ICA_AGENT_ID environment variable is not set');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Made with Bob
