/**
 * ICA Agent API TypeScript types
 * 
 * These types define the request/response structure for the ICA Agent API.
 * Note: ICA Agent API handles BOTH analysis AND chat (as per AGENTS.md)
 */

export interface ICAAgentConfig {
  apiUrl: string;  // Full URL including agent ID and query params
  apiKey: string;
  agentId?: string;  // Optional - not needed when using full URL
  timeout: number;
  maxRetries: number;
}

export interface ICAAnalysisRequest {
  projectId: string;
  files: Array<{
    filename: string;
    content: string;
    type: string;
  }>;
  options?: {
    includeRecommendations?: boolean;
    analyzeDependencies?: boolean;
    calculateTechnicalDebt?: boolean;
  };
  sessionId?: string; // Optional session ID for maintaining conversation context
}

export interface ICAAnalysisResponse {
  analysis_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  summary?: {
    total_programs: number;
    total_jcl_jobs: number;
    total_copybooks: number;
    total_loc: number;
    languages: Record<string, number>;
    complexity_distribution: {
      low: number;
      medium: number;
      high: number;
    };
  };
  programs?: Array<{
    id: string;
    name: string;
    type: string;
    language: string;
    loc: number;
    complexity: number;
    dependencies: string[];
    technical_debt_score: number;
    issues: Array<{
      severity: string;
      description: string;
      line: number;
      rule_id: string;
    }>;
  }>;
  dependencies?: Array<{
    from: string;
    to: string;
    type: string;
    strength: number;
  }>;
  technical_debt_summary?: {
    total_score: number;
    categories: {
      code_quality: number;
      maintainability: number;
      security: number;
      performance: number;
    };
    top_issues: Array<{
      severity: string;
      category: string;
      description: string;
      affected_files: string[];
      ica_rule_id?: string;
    }>;
  };
  recommendations?: {
    strategy: string;
    confidence: number;
    ica_rules_applied: string[];
    components: Array<{
      name: string;
      current_tech: string;
      recommended_tech: string;
      effort: string;
      priority: number;
      rationale: string;
      ica_rule_citations: string[];
    }>;
    estimated_effort: {
      hours: number;
      complexity: string;
    };
    risks: Array<{
      description: string;
      severity: string;
      mitigation: string;
    }>;
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface ICAChatRequest {
  projectId: string;
  analysisId: string;
  message: string;
  context?: {
    previousMessages?: Array<{
      role: 'user' | 'assistant';
      content: string;
    }>;
  };
}

export interface ICAChatResponse {
  message: string;
  ica_rules_cited: string[];
  suggestions?: string[];
  code_examples?: Array<{
    language: string;
    code: string;
    description: string;
  }>;
  error?: {
    code: string;
    message: string;
  };
}

export interface ICAContextStudioRule {
  id: string;
  title: string;
  category: string;
  description: string;
  applies_to: string[];
  recommendation: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface ICAAgentError {
  code: string;
  message: string;
  statusCode: number;
  details?: any;
  retryable: boolean;
}

export interface ICACacheEntry {
  key: string;
  response: ICAAnalysisResponse | ICAChatResponse;
  expiresAt: string;
  createdAt: string;
}

// Made with Bob
