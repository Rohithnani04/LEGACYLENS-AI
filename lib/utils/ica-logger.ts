/**
 * ICA Agent Request/Response Logger
 * Logs all ICA Agent API calls to files for debugging
 */

import fs from 'fs';
import path from 'path';

const LOG_DIR = path.join(process.cwd(), 'logs', 'ica-agent');

/**
 * Ensure log directory exists
 */
function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

/**
 * Generate timestamp for filenames
 */
function getTimestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

/**
 * Log ICA Agent request to file
 */
export function logICARequest(
  type: 'recommendations' | 'implementation_guide',
  projectId: string,
  request: any
): void {
  try {
    ensureLogDir();
    
    const timestamp = getTimestamp();
    const filename = `${timestamp}_${type}_request_${projectId}.json`;
    const filepath = path.join(LOG_DIR, filename);
    
    const logData = {
      timestamp: new Date().toISOString(),
      type,
      projectId,
      request: {
        message: request.message?.substring(0, 500) + '...', // Truncate long messages
        sessionId: request.sessionId,
        context: request.context,
      },
    };
    
    fs.writeFileSync(filepath, JSON.stringify(logData, null, 2));
    console.log(`📝 [ICA Logger] Request logged to: ${filename}`);
  } catch (error) {
    console.error('❌ [ICA Logger] Failed to log request:', error);
  }
}

/**
 * Log ICA Agent response to file
 */
export function logICAResponse(
  type: 'recommendations' | 'implementation_guide',
  projectId: string,
  response: any
): void {
  try {
    ensureLogDir();
    
    const timestamp = getTimestamp();
    const filename = `${timestamp}_${type}_response_${projectId}.json`;
    const filepath = path.join(LOG_DIR, filename);
    
    const logData = {
      timestamp: new Date().toISOString(),
      type,
      projectId,
      response,
    };
    
    fs.writeFileSync(filepath, JSON.stringify(logData, null, 2));
    console.log(`📝 [ICA Logger] Response logged to: ${filename}`);
  } catch (error) {
    console.error('❌ [ICA Logger] Failed to log response:', error);
  }
}

/**
 * Log parsing result
 */
export function logParsingResult(
  type: 'recommendations' | 'implementation_guide',
  projectId: string,
  parsed: any,
  success: boolean,
  error?: any
): void {
  try {
    ensureLogDir();
    
    const timestamp = getTimestamp();
    const filename = `${timestamp}_${type}_parsed_${projectId}.json`;
    const filepath = path.join(LOG_DIR, filename);
    
    // Build type-specific parsed data summary
    let parsedSummary: any = {
      keys: Object.keys(parsed),
    };
    
    if (type === 'recommendations') {
      // Recommendations-specific fields
      parsedSummary = {
        ...parsedSummary,
        strategy: parsed.strategy || 'N/A',
        componentsCount: parsed.components?.length || 0,
        roadmapPhases: parsed.roadmap?.length || 0,
        targetArchitecture: parsed.target_architecture?.style || parsed.targetArchitecture || 'N/A',
      };
    } else if (type === 'implementation_guide') {
      // Calculate test breakdown by type
      const testExamples = parsed.testing?.test_examples || [];
      const testBreakdown = testExamples.reduce(
        (counts: any, example: any) => {
          if (example.type === 'unit') counts.unit += 1;
          else if (example.type === 'integration') counts.integration += 1;
          else if (example.type === 'e2e') counts.e2e += 1;
          else counts.other += 1;
          return counts;
        },
        { unit: 0, integration: 0, e2e: 0, other: 0 }
      );
      
      // Implementation guide-specific fields
      parsedSummary = {
        ...parsedSummary,
        setupPrerequisites: parsed.setup?.prerequisites?.length || 0,
        setupEnvironmentSteps: parsed.setup?.environment_setup?.length || 0,
        codeTemplates: parsed.code_templates?.length || 0,
        testExamples: parsed.testing?.test_examples?.length || 0,
        testBreakdown, // Add detailed test breakdown
        complianceItems: parsed.ica_compliance?.compliance_checklist?.length || 0,
      };
    }
    
    const logData = {
      timestamp: new Date().toISOString(),
      type,
      projectId,
      success,
      error: error ? String(error) : undefined,
      parsed: success ? parsedSummary : undefined,
    };
    
    fs.writeFileSync(filepath, JSON.stringify(logData, null, 2));
    console.log(`📝 [ICA Logger] Parsing result logged to: ${filename}`);
  } catch (error) {
    console.error('❌ [ICA Logger] Failed to log parsing result:', error);
  }
}

/**
 * Get list of log files
 */
export function getLogFiles(): string[] {
  try {
    ensureLogDir();
    return fs.readdirSync(LOG_DIR)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse(); // Most recent first
  } catch (error) {
    console.error('❌ [ICA Logger] Failed to list log files:', error);
    return [];
  }
}

/**
 * Read a specific log file
 */
export function readLogFile(filename: string): any {
  try {
    const filepath = path.join(LOG_DIR, filename);
    const content = fs.readFileSync(filepath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error('❌ [ICA Logger] Failed to read log file:', error);
    return null;
  }
}

/**
 * Clean up old log files (keep last N files)
 */
export function cleanupOldLogs(keepCount: number = 50): void {
  try {
    const files = getLogFiles();
    if (files.length > keepCount) {
      const filesToDelete = files.slice(keepCount);
      filesToDelete.forEach(file => {
        const filepath = path.join(LOG_DIR, file);
        fs.unlinkSync(filepath);
      });
      console.log(`🧹 [ICA Logger] Cleaned up ${filesToDelete.length} old log files`);
    }
  } catch (error) {
    console.error('❌ [ICA Logger] Failed to cleanup logs:', error);
  }
}

// Made with Bob
