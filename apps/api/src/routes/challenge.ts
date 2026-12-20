import type { MeeroFastifyApp } from '../app.js';
import { evaluateJudgeCase } from '../lib/judge-evaluator.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

/**
 * Isolated provisional Deception Challenge evaluation route (MEERO-005 / ISS-001).
 * Zero dependency on Clerk workspaces, PostgreSQL, Qdrant, or seeded company records.
 * Kept replaceable until official organizer API contract is finalized.
 */
export function registerChallengeRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.post(
    '/api/v1/challenge/evaluate',
    {
      schema: {
        tags: ['public', 'challenge'],
        summary: 'Provisional isolated Deception Challenge evaluation endpoint (simulated only)',
      },
    },
    async (req, reply) => {
      const rl = await deps.rateLimiter.check(`challenge:${req.ip}`);
      if (!rl.allowed) {
        throw new ApiHttpError(429, 'RATE_LIMITED', 'Rate limit exceeded. Try again shortly.');
      }

      const challengeOutput = evaluateJudgeCase(req.body, deps.evaluateDecision);

      return reply.code(200).send(challengeOutput);
    },
  );
}
