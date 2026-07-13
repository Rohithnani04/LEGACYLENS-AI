/**
 * Analysis API Route
 *
 * POST /api/projects/:id/analyze - Trigger code analysis using ICA Agent
 * GET /api/projects/:id/analyze - Get analysis status
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  validateProjectExists,
  updateProjectStatus,
  getProjectFiles,
  createAnalysis,
  updateAnalysis,
  getProjectAnalysis,
} from '@/lib/services/project-service';
import { icaAgentClient } from '@/lib/services/ica-agent';
import { buildFileRelationshipGraph } from '@/lib/services/file-relationship-graph';
import { readFileWithFallback } from '@/lib/services/file-processor';
import { analysisProgress } from '@/lib/services/analysis-progress';
import { generateRecommendations, generateImplementationGuide } from '@/lib/services/ica-recommendations';
import { processInParallelWithProgress } from '@/lib/utils/parallel-processor';
import path from 'path';

const UPLOAD_DIR = process.env.UPLOAD_DIR || '../database/uploads';
const CONCURRENCY_LIMIT = 100; // Process up to 100 files in parallel

/**
 * POST /api/projects/:id/analyze
 * Trigger analysis using ICA Agent API
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const logs: string[] = [];
  const log = (message: string) => {
    console.log(message);
    logs.push(message);
  };

  log('🎯 [API Route] POST /api/projects/[id]/analyze called');
  
  const { id: projectId } = await context.params;
  log(`📋 [API Route] Project ID: ${projectId}`);

  try {
    log('✅ [API Route] Starting analysis process...');

    // Validate project exists
    const exists = await validateProjectExists(projectId);
    if (!exists) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project not found',
          logs,
        },
        { status: 404 }
      );
    }

    // Get project files
    const files = await getProjectFiles(projectId);
    if (files.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'No files uploaded for this project',
          logs,
        },
        { status: 400 }
      );
    }

    // Update project status
    await updateProjectStatus(projectId, 'analyzing');

    // Create analysis record
    const analysisId = await createAnalysis(projectId);

    log(`🔍 Starting analysis for project: ${projectId}`);

    // Filter code files only (exclude .md, .txt, DATA files, etc.)
    const codeFileTypes = ['COBOL', 'JCL', 'SAS', 'COPYBOOK', 'PROC'];
    const codeFiles = files.filter(file =>
      codeFileTypes.includes(file.file_type) &&
      !file.file_path.toUpperCase().includes('/DATA/')
    );
    
    log(`📊 Found ${codeFiles.length} code files to analyze (${files.length} total files)`);

    // Initialize progress tracking
    analysisProgress.init(projectId, codeFiles.length);

    // Analyze files in parallel with concurrency limit
    const fileDb = (await import('@/lib/db/sqlite')).fileDb;
    
    log(`🚀 Starting parallel analysis with concurrency limit of ${CONCURRENCY_LIMIT}...`);
    
    const { results, errors } = await processInParallelWithProgress(
      codeFiles,
      async (file, index) => {
        log(`📄 Analyzing ${file.filename} (${file.file_type})...`);
        
        // Read file content
        const filePath = path.join(UPLOAD_DIR, projectId, file.file_path);
        const content = readFileWithFallback(filePath);

        // Send individual request to ICA Agent for description
        const description = await icaAgentClient.analyzeCode({
          projectId,
          files: [{
            filename: file.filename,
            content: content,
            type: file.file_type,
          }],
          options: {
            includeRecommendations: false,
            analyzeDependencies: false,
            calculateTechnicalDebt: false,
          },
        });

        // Store description in database (extract summary text from response)
        const descriptionText = typeof description === 'string'
          ? description
          : (typeof description.summary === 'string' ? description.summary : JSON.stringify(description));

        // Generate detailed markdown documentation
        log(`📝 Generating detailed markdown for ${file.filename}...`);
        let detailedMarkdown = '';
        let complexityScore = 0;
        let complexityLevel = 'low';
        
        try {
          detailedMarkdown = await icaAgentClient.generateDetailedMarkdown({
            filename: file.filename,
            content: content,
            type: file.file_type,
            linesOfCode: (file as any).lines_of_code || undefined,
          });
          log(`✅ Detailed markdown generated for ${file.filename}`);
          
          // Extract complexity score from markdown (ICA Agent includes it in Technical Details section)
          const complexityMatch = detailedMarkdown.match(/Complexity[:\s]+(\d+)/i);
          if (complexityMatch) {
            complexityScore = parseInt(complexityMatch[1], 10);
          } else {
            // Fallback: estimate based on lines of code
            const loc = (file as any).lines_of_code || 0;
            if (loc < 100) complexityScore = 5;
            else if (loc < 300) complexityScore = 10;
            else if (loc < 500) complexityScore = 15;
            else if (loc < 1000) complexityScore = 20;
            else complexityScore = 25;
          }
          
          // Determine complexity level
          if (complexityScore < 10) complexityLevel = 'low';
          else if (complexityScore < 20) complexityLevel = 'medium';
          else if (complexityScore < 30) complexityLevel = 'high';
          else complexityLevel = 'very high';
          
          log(`📊 Complexity for ${file.filename}: ${complexityScore} (${complexityLevel})`);
        } catch (markdownError: any) {
          log(`⚠️ Failed to generate markdown for ${file.filename}: ${markdownError.message}`);
          detailedMarkdown = `# ${file.filename}\n\nDetailed documentation could not be generated at this time.`;
        }

        // Update file with description, markdown, and complexity
        await fileDb.updateDescriptionMarkdownAndComplexity(
          file.id,
          descriptionText,
          detailedMarkdown,
          complexityScore,
          complexityLevel
        );
        
        log(`✅ ${file.filename} analyzed (${index + 1}/${codeFiles.length})`);
        
        return { success: true, filename: file.filename };
      },
      (completed, total, currentFile) => {
        // Update progress tracker
        analysisProgress.update(projectId, completed, currentFile.filename);
      },
      CONCURRENCY_LIMIT
    );

    // Log errors if any
    if (errors.length > 0) {
      log(`⚠️ ${errors.length} files failed to analyze:`);
      errors.forEach(({ index, error }) => {
        const file = codeFiles[index];
        log(`  - ${file.filename}: ${error.message}`);
      });
    }

    const analyzedCount = results.filter(r => r).length;
    log(`✅ Analysis complete: ${analyzedCount}/${codeFiles.length} files analyzed successfully`);

    // Build file relationship graph
    log('📊 Building file relationship graph...');
    try {
      const graphResult = await buildFileRelationshipGraph(projectId);
      log(`✅ Graph built: ${graphResult.nodesCreated} nodes, ${graphResult.edgesCreated} edges`);
    } catch (graphError: any) {
      log(`⚠️ Graph building failed: ${graphError.message}`);
      // Don't fail the entire analysis if graph building fails
    }

    // Generate recommendations AND project documentation in parallel
    log('🚀 Starting parallel generation: recommendations + project documentation...');
    
    // Collect file summaries for both processes
    const fileSummaries = codeFiles.map(file => ({
      filename: file.filename,
      type: file.file_type,
      linesOfCode: (file as any).lines_of_code || 0,
      complexity: (file as any).complexity_score || 0,
      description: (file as any).description || 'No description available',
    }));
    
    const totalLinesOfCode = fileSummaries.reduce((sum, f) => sum + f.linesOfCode, 0);
    
    // Get project details for documentation
    const { projectDb } = await import('@/lib/db/sqlite');
    const details = await projectDb.getById(projectId);
    
    // Run recommendations and project documentation generation in parallel
    const [recommendationsResult, projectDocumentationResult] = await Promise.allSettled([
      // Generate recommendations (existing logic)
      (async () => {
        try {
          log('🎯 Generating modernization recommendations...');
          const filesForRecommendations = [];
          for (const file of codeFiles) {
            try {
              const filePath = path.join(UPLOAD_DIR, projectId, file.file_path);
              const content = readFileWithFallback(filePath);
              filesForRecommendations.push({
                filename: file.filename,
                type: file.file_type,
                content: content,
                linesOfCode: (file as any).lines_of_code || 0,
                complexity: (file as any).complexity_score || 0,
              });
            } catch (fileError: any) {
              log(`⚠️ Could not read ${file.filename} for recommendations`);
            }
          }

          if (filesForRecommendations.length > 0) {
            const recs = await generateRecommendations(projectId, filesForRecommendations);
            log(`✅ Recommendations generated: ${recs.strategy} strategy`);
            return recs;
          }
          return null;
        } catch (recError: any) {
          log(`⚠️ Recommendations generation failed: ${recError.message}`);
          return null;
        }
      })(),

      // Generate project documentation (new logic)
      (async () => {
        try {
          log('📚 Generating comprehensive project documentation...');
          const projectDoc = await icaAgentClient.generateProjectDocumentation({
            projectId,
            projectName: details.name,
            files: fileSummaries,
            totalFiles: codeFiles.length,
            totalLinesOfCode,
            analysisResults: {
              recommendations: null,
              technicalDebt: null,
              dependencies: null,
            },
          });
          log(`✅ Project documentation generated (${projectDoc.length} characters)`);
          return projectDoc;
        } catch (docError: any) {
          log(`⚠️ Project documentation generation failed: ${docError.message}`);
          return null;
        }
      })(),
    ]);

    // Extract results
    const recommendations = recommendationsResult.status === 'fulfilled' ? recommendationsResult.value : null;
    const projectDocumentation = projectDocumentationResult.status === 'fulfilled' ? projectDocumentationResult.value : null;

    log(`✅ Parallel generation complete - Recs: ${recommendations ? 'Success' : 'Failed'}, Docs: ${projectDocumentation ? 'Success' : 'Failed'}`);

    // Generate implementation guide if recommendations succeeded
    let implementationGuide = null;
    if (recommendations) {
      try {
        log('📘 Generating implementation guide...');
        implementationGuide = await generateImplementationGuide(projectId, recommendations);
        log(`✅ Implementation guide generated`);
      } catch (guideError: any) {
        log(`⚠️ Implementation guide generation failed`);
      }
    }

    // Mark progress as complete
    analysisProgress.complete(projectId);

    // Update analysis record with recommendations, implementation guide, and project documentation
    await updateAnalysis(analysisId, {
      status: 'completed',
      ica_analysis_id: analysisId,
      summary: {
        total_files: files.length,
        code_files: codeFiles.length,
        analyzed_files: analyzedCount,
      },
      programs: [],
      dependencies: [],
      recommendations: recommendations || undefined,
      implementation_guide: implementationGuide || undefined,
      project_documentation: projectDocumentation || undefined,
      completed_at: new Date().toISOString(),
    });

    // Update project status
    await updateProjectStatus(projectId, 'completed');

    return NextResponse.json({
      success: true,
      analysisId,
      status: 'completed',
      summary: {
        total_files: files.length,
        code_files: codeFiles.length,
        analyzed_files: analyzedCount,
        testing_mode: true,
      },
      logs,
    });

  } catch (error: any) {
    log(`❌ POST /api/projects/${projectId}/analyze error: ${error.message}`);
    log(`❌ Error stack: ${error.stack}`);
    log(`❌ Error details: ${JSON.stringify(error, null, 2)}`);

    // Mark progress as error
    analysisProgress.error(projectId, error.message);

    // Update project and analysis status to failed
    try {
      await updateProjectStatus(projectId, 'failed');
      const analysis = await getProjectAnalysis(projectId);
      if (analysis) {
        await updateAnalysis(analysis.id, {
          status: 'failed',
          error_message: error.message,
          completed_at: new Date().toISOString(),
        });
      }
    } catch (statusError) {
      log(`Failed to update status: ${statusError}`);
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Analysis failed',
        logs,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/projects/:id/analyze
 * Get analysis status and results
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;

  try {

    // Validate project exists
    const exists = await validateProjectExists(projectId);
    if (!exists) {
      return NextResponse.json(
        {
          success: false,
          error: 'Project not found',
        },
        { status: 404 }
      );
    }

    // Get analysis
    const analysis = await getProjectAnalysis(projectId);

    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: 'No analysis found for this project',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      analysis,
    });

  } catch (error: any) {
    console.error(`❌ GET /api/projects/${projectId}/analyze error:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch analysis',
      },
      { status: 500 }
    );
  }
}


// Made with Bob
