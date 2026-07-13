/**
 * Code Analyzer Utility
 * 
 * Calculates metrics like LOC and complexity for mainframe code files
 * without relying on external APIs.
 */

export interface FileMetrics {
  filename: string;
  type: string;
  loc: number;
  blank_lines: number;
  comment_lines: number;
  code_lines: number;
  complexity: number;
  complexity_level: 'low' | 'medium' | 'high';
}

export interface CodebaseMetrics {
  total_files: number;
  total_loc: number;
  total_code_lines: number;
  total_blank_lines: number;
  total_comment_lines: number;
  languages: Record<string, number>;
  complexity_distribution: {
    low: number;
    medium: number;
    high: number;
  };
  files: FileMetrics[];
}

/**
 * Calculate Lines of Code (LOC) for a file
 */
export function calculateLOC(content: string): {
  total: number;
  blank: number;
  comment: number;
  code: number;
} {
  const lines = content.split('\n');
  let blank = 0;
  let comment = 0;
  let code = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed === '') {
      blank++;
    } else if (isCommentLine(trimmed)) {
      comment++;
    } else {
      code++;
    }
  }

  return {
    total: lines.length,
    blank,
    comment,
    code,
  };
}

/**
 * Check if a line is a comment
 */
function isCommentLine(line: string): boolean {
  // COBOL comments (asterisk in column 7 or inline comments)
  if (line.startsWith('*') || line.startsWith('//')) {
    return true;
  }
  
  // JCL comments
  if (line.startsWith('//*')) {
    return true;
  }
  
  // SAS comments
  if (line.startsWith('*') || line.includes('/*')) {
    return true;
  }
  
  return false;
}

/**
 * Calculate cyclomatic complexity for a file
 * Based on control flow statements
 */
export function calculateComplexity(content: string, fileType: string): number {
  let complexity = 1; // Base complexity
  
  const upperContent = content.toUpperCase();
  
  if (fileType === 'COBOL') {
    // COBOL control flow keywords
    complexity += countOccurrences(upperContent, /\bIF\b/g);
    complexity += countOccurrences(upperContent, /\bEVALUATE\b/g);
    complexity += countOccurrences(upperContent, /\bWHEN\b/g);
    complexity += countOccurrences(upperContent, /\bPERFORM\s+UNTIL\b/g);
    complexity += countOccurrences(upperContent, /\bPERFORM\s+VARYING\b/g);
    complexity += countOccurrences(upperContent, /\bGO\s+TO\b/g);
    complexity += countOccurrences(upperContent, /\bAND\b/g) * 0.5;
    complexity += countOccurrences(upperContent, /\bOR\b/g) * 0.5;
    
  } else if (fileType === 'JCL') {
    // JCL complexity based on job steps and conditions
    complexity += countOccurrences(upperContent, /\/\/\w+\s+EXEC\b/g);
    complexity += countOccurrences(upperContent, /\bCOND=/g);
    complexity += countOccurrences(upperContent, /\bIF\b/g);
    
  } else if (fileType === 'SAS') {
    // SAS control flow
    complexity += countOccurrences(upperContent, /\bIF\b/g);
    complexity += countOccurrences(upperContent, /\bELSE\b/g);
    complexity += countOccurrences(upperContent, /\bDO\b/g);
    complexity += countOccurrences(upperContent, /\bWHILE\b/g);
    complexity += countOccurrences(upperContent, /\bUNTIL\b/g);
  }
  
  return Math.round(complexity);
}

/**
 * Count regex matches in content
 */
function countOccurrences(content: string, regex: RegExp): number {
  const matches = content.match(regex);
  return matches ? matches.length : 0;
}

/**
 * Determine complexity level based on score
 */
export function getComplexityLevel(complexity: number): 'low' | 'medium' | 'high' {
  if (complexity <= 10) return 'low';
  if (complexity <= 20) return 'medium';
  return 'high';
}

/**
 * Analyze a single file
 */
export function analyzeFile(filename: string, content: string, type: string): FileMetrics {
  const loc = calculateLOC(content);
  const complexity = calculateComplexity(content, type);
  
  return {
    filename,
    type,
    loc: loc.total,
    blank_lines: loc.blank,
    comment_lines: loc.comment,
    code_lines: loc.code,
    complexity,
    complexity_level: getComplexityLevel(complexity),
  };
}

/**
 * Analyze entire codebase
 */
export function analyzeCodebase(files: Array<{ filename: string; content: string; type: string }>): CodebaseMetrics {
  const fileMetrics = files.map(file => analyzeFile(file.filename, file.content, file.type));
  
  const languages: Record<string, number> = {};
  const complexityDist = { low: 0, medium: 0, high: 0 };
  
  let totalLOC = 0;
  let totalCodeLines = 0;
  let totalBlankLines = 0;
  let totalCommentLines = 0;
  
  for (const metrics of fileMetrics) {
    // Count by language
    languages[metrics.type] = (languages[metrics.type] || 0) + 1;
    
    // Count by complexity level
    complexityDist[metrics.complexity_level]++;
    
    // Sum totals
    totalLOC += metrics.loc;
    totalCodeLines += metrics.code_lines;
    totalBlankLines += metrics.blank_lines;
    totalCommentLines += metrics.comment_lines;
  }
  
  return {
    total_files: files.length,
    total_loc: totalLOC,
    total_code_lines: totalCodeLines,
    total_blank_lines: totalBlankLines,
    total_comment_lines: totalCommentLines,
    languages,
    complexity_distribution: complexityDist,
    files: fileMetrics,
  };
}

// Made with Bob