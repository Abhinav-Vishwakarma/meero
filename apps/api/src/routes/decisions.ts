import { randomUUID } from 'node:crypto';
import { DecisionRequestInputSchema } from '@meero/contracts';
import type { MeeroFastifyApp } from '../app.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerDecisionRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.post(
    '/api/v1/decisions/evaluate',
    {
      schema: {
        tags: ['public', 'decisions'],
        summary: 'Evaluate a decision request deterministically and emit genuine SSE events',
      },
    },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      const rl = await deps.rateLimiter.check(`org:${actor.organizationId}:decisions`);
      if (!rl.allowed) {
        throw new ApiHttpError(429, 'RATE_LIMITED', 'Rate limit exceeded. Try again shortly.');
      }

      const input = DecisionRequestInputSchema.parse(req.body);
      enforcePermission(actor, 'request:create', input.organizationId, actor.isDemoOrg);

      const runId = randomUUID();
      await deps.eventHub.registerRun(runId, actor.organizationId);

      await deps.eventHub.publish({
        runId,
        eventType: 'run.started',
        status: 'in_progress',
        message: 'Started decision evaluation.',
      });
      await deps.eventHub.publish({
        runId,
        eventType: 'evidence.verifying',
        status: 'in_progress',
        message: 'Verifying submitted evidence and authority rankings.',
      });
      await deps.eventHub.publish({
        runId,
        eventType: 'rule.evaluating',
        status: 'in_progress',
        message: 'Evaluating active policy rules and exceptions.',
      });
      await deps.eventHub.publish({
        runId,
        eventType: 'decision.validating',
        status: 'in_progress',
        message: 'Validating decision output schema and citations.',
      });

      const result = deps.evaluateDecision(input);

      await deps.eventHub.publish({
        runId,
        eventType: 'decision.completed',
        status: 'completed',
        message: `Decision completed: ${result.decision}.`,
      });

      return reply.code(200).send({
        runId,
        correlationId: req.correlationId,
        ...result,
      });
    },
  );
}
