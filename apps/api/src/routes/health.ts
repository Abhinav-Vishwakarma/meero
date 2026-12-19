import type { MeeroFastifyApp } from '../app.js';
import type { AppDependencies } from '../types.js';

export function registerHealthRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get(
    '/health/live',
    {
      schema: {
        tags: ['public', 'health'],
        summary: 'Liveness probe',
      },
    },
    async () => ({ status: 'ok' }),
  );

  app.get(
    '/health/ready',
    {
      schema: {
        tags: ['public', 'health'],
        summary: 'Readiness probe',
      },
    },
    async (_req, reply) => {
      const checks = await deps.checkReadiness();
      const healthy = checks.db === 'ok' && checks.cache === 'ok';
      return reply.code(healthy ? 200 : 503).send({
        status: healthy ? 'ready' : 'degraded',
        checks,
      });
    },
  );
}
