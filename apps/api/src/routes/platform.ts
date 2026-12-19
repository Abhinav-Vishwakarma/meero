import { organizations } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { requireDatabase } from '../lib/audit.js';
import { authenticateRequest } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerPlatformRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/platform/overview', { schema: { tags: ['platform'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    if (actor.role !== 'platform_super_admin') {
      throw new ApiHttpError(403, 'FORBIDDEN', 'Platform Super Admin access required.');
    }
    const db = requireDatabase(deps.db);
    // Metadata only — NEVER exposes private tenant documents or evidence
    const orgs = await db
      .select({
        id: organizations.id,
        slug: organizations.slug,
        name: organizations.name,
        isDemo: organizations.isDemo,
        status: organizations.status,
        createdAt: organizations.createdAt,
      })
      .from(organizations);

    const readiness = await deps.checkReadiness();
    return {
      organizations: orgs,
      health: readiness,
      metrics: deps.metrics.snapshot(),
    };
  });
}
