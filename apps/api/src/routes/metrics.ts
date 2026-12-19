import type { MeeroFastifyApp } from '../app.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import type { AppDependencies } from '../types.js';

export function registerMetricsRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get(
    '/api/v1/metrics',
    {
      schema: {
        tags: ['internal', 'observability'],
        summary: 'Return aggregated API and model-usage metrics (audit:read required)',
      },
    },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'audit:read', actor.organizationId, actor.isDemoOrg);
      return deps.metrics.snapshot();
    },
  );
}
