import { ChallengeEvaluateOutputSchema, DecisionRequestInputSchema } from '@meero/contracts';
import type { MeeroFastifyApp } from '../app.js';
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

      const input = DecisionRequestInputSchema.parse(req.body);
      const result = deps.evaluateDecision(input);

      const challengeOutput = ChallengeEvaluateOutputSchema.parse({
        case_id: input.requestId,
        decision: result.decision,
        reason_code: result.reasonCodes[0] ?? 'POLICY_EVALUATED',
        evidence_ids: [...result.policyVersionIds, ...result.evidenceVersionIds],
        missing_fields: result.missingFields,
        explanation: result.reasonSummary,
        simulated: true,
      });

      return reply.code(200).send(challengeOutput);
    },
  );
}
