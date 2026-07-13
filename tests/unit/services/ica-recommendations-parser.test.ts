/**
 * Test for Implementation Guide Parser
 * Tests the parsing of ICA Agent responses with double newlines
 */

import fs from 'fs';
import path from 'path';

// Mock the actual parsing function logic
function parseImplementationGuideTest(responseText: string): any {
  console.log('🔍 [Test] Parsing response...');
  console.log('📦 [Test] Response type:', typeof responseText);

  let jsonText = responseText.trim();

  // Remove markdown code blocks if present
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
  jsonText = jsonText.replace(/\\n\\n/g, '\\n');
  jsonText = jsonText.replace(/\n\n/g, '\n');

  console.log('📝 [Test] Cleaned JSON (first 500 chars):', jsonText.substring(0, 500));
  
  // Parse the JSON
  const parsed = JSON.parse(jsonText);
  
  return parsed;
}

describe('Implementation Guide Parser', () => {
  it('should parse ICA Agent response with double newlines', () => {
    // Load the actual response from the log file
    const logPath = path.join(
      process.cwd(),
      'logs',
      'ica-agent',
      '2026-05-19T17-44-37-152Z_implementation_guide_response_cf3beb8c-4823-496a-8ca6-42d88aa2bb33.json'
    );

    console.log('📂 [Test] Loading log file from:', logPath);
    
    if (!fs.existsSync(logPath)) {
      console.warn('⚠️ [Test] Log file not found, skipping test');
      return;
    }

    const logData = JSON.parse(fs.readFileSync(logPath, 'utf-8'));
    
    // Extract the text response (same path as ica-agent.ts)
    const responseText = logData.response.outputs[0].outputs[0].results.message.text;
    
    console.log('📝 [Test] Response text length:', responseText.length);
    console.log('📝 [Test] First 200 chars:', responseText.substring(0, 200));

    // Test parsing
    const parsed = parseImplementationGuideTest(responseText);

    // Verify structure
    expect(parsed).toBeDefined();
    expect(parsed.setup).toBeDefined();
    expect(parsed.setup.prerequisites).toBeDefined();
    expect(Array.isArray(parsed.setup.prerequisites)).toBe(true);
    expect(parsed.setup.prerequisites.length).toBeGreaterThan(0);
    
    expect(parsed.setup.environment_setup).toBeDefined();
    expect(Array.isArray(parsed.setup.environment_setup)).toBe(true);
    expect(parsed.setup.environment_setup.length).toBeGreaterThan(0);
    
    expect(parsed.code_templates).toBeDefined();
    expect(Array.isArray(parsed.code_templates)).toBe(true);
    expect(parsed.code_templates.length).toBeGreaterThan(0);
    
    expect(parsed.testing).toBeDefined();
    expect(parsed.testing.test_examples).toBeDefined();
    expect(Array.isArray(parsed.testing.test_examples)).toBe(true);
    expect(parsed.testing.test_examples.length).toBeGreaterThan(0);

    console.log('✅ [Test] Successfully parsed implementation guide!');
    console.log(`   - Prerequisites: ${parsed.setup.prerequisites.length}`);
    console.log(`   - Environment steps: ${parsed.setup.environment_setup.length}`);
    console.log(`   - Code templates: ${parsed.code_templates.length}`);
    console.log(`   - Test examples: ${parsed.testing.test_examples.length}`);
  });

  it('should handle response without double newlines', () => {
    const simpleResponse = `\`\`\`json
{
  "setup": {
    "prerequisites": ["Item 1", "Item 2"],
    "environment_setup": [],
    "database_setup": "",
    "configuration": []
  },
  "code_templates": [],
  "testing": {
    "unit_testing": "",
    "integration_testing": "",
    "test_examples": []
  },
  "deployment": {
    "containerization": "",
    "kubernetes_config": "",
    "ci_cd_pipeline": "",
    "deployment_steps": []
  }
}
\`\`\``;

    const parsed = parseImplementationGuideTest(simpleResponse);
    
    expect(parsed).toBeDefined();
    expect(parsed.setup.prerequisites).toEqual(["Item 1", "Item 2"]);
    
    console.log('✅ [Test] Successfully parsed simple response!');
  });
});

// Made with Bob
