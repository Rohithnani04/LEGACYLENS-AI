/**
 * Health Check API Route
 *
 * GET /api/health - Check system health and dependencies
 */

import { NextResponse } from 'next/server';
import { projectDb } from '@/lib/db/sqlite';
import { validateICAAgentConfig } from '@/lib/services/ica-agent';

export async function GET() {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      sqlite: false,
      icaAgent: false,
    },
    errors: [] as string[],
  };

  // Check SQLite
  try {
    projectDb.getAll();
    health.services.sqlite = true;
  } catch (error: any) {
    health.services.sqlite = false;
    health.errors.push(`SQLite: ${error.message}`);
  }

  // Check ICA Agent configuration
  const icaConfig = validateICAAgentConfig();
  health.services.icaAgent = icaConfig.valid;
  if (!icaConfig.valid) {
    health.errors.push(...icaConfig.errors.map(e => `ICA Agent: ${e}`));
  }

  // Determine overall status
  const allHealthy = Object.values(health.services).every(s => s === true);
  health.status = allHealthy ? 'healthy' : 'degraded';

  const statusCode = allHealthy ? 200 : 503;

  return NextResponse.json(health, { status: statusCode });
}

// Made with Bob
