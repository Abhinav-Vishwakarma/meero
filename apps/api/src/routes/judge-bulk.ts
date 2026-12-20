import { JudgeBulkPayloadSchema, UuidSchema } from '@meero/contracts';
import type { MeeroFastifyApp } from '../app.js';
import { JudgeBulkQueue } from '../lib/judge-bulk-queue.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

/** Authenticated companion for judges; it does not alter the public challenge endpoint. */
export function registerJudgeBulkRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  const queue = new JudgeBulkQueue(deps);

  app.post('/api/v1/judge/bulk/validate', { schema: { tags: ['judge-bulk'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const payload = queue.validate(req.body);
    const expected = payload.cases.reduce<Record<string, number>>((counts, item) => {
      const outcome = item.expected?.decision;
      if (outcome) counts[outcome] = (counts[outcome] ?? 0) + 1;
      return counts;
    }, {});
    return { valid: true, requestCount: payload.cases.length, expectedDistribution: expected };
  });

  app.post('/api/v1/judge/bulk/evaluate', { schema: { tags: ['judge-bulk'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    JudgeBulkPayloadSchema.parse(req.body);
    const rate = await deps.rateLimiter.check(`judge-bulk:${actor.organizationId}:${actor.principalId}`);
    if (!rate.allowed) {
      throw new ApiHttpError(429, 'RATE_LIMITED', 'Bulk evaluation submission rate limit exceeded.');
    }
    try {
      const job = await queue.enqueue(req.body, actor.organizationId);
      return reply.code(202).send(job);
    } catch (error: unknown) {
      if (error instanceof Error && error.message.includes('already in progress')) {
        throw new ApiHttpError(409, 'POLICY_CONFLICT', error.message);
      }
      if (error instanceof Error && error.message.includes('Redis-compatible cache')) {
        throw new ApiHttpError(503, 'CACHE_UNAVAILABLE', 'Bulk evaluation queue is unavailable.');
      }
      throw error;
    }
  });

  app.get<{ Params: { jobId: string } }>(
    '/api/v1/judge/bulk/:jobId',
    { schema: { tags: ['judge-bulk'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
      const jobId = UuidSchema.parse(req.params.jobId);
      const job = await queue.get(jobId, actor.organizationId);
      if (!job) throw new ApiHttpError(404, 'NOT_FOUND', 'Bulk evaluation job not found.');
      return job;
    },
  );
}
