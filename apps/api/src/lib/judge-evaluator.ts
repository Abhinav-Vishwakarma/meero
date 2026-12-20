import {
  ChallengeEvaluateOutputSchema,
  DecisionRequestInputSchema,
  type ChallengeEvaluateOutput,
  type DecisionEvaluationOutput,
  type DecisionRequestInput,
} from '@meero/contracts';

export type EvaluateDecision = (input: DecisionRequestInput) => DecisionEvaluationOutput;

/** The one isolated evaluator and output mapper shared by public and bulk judge flows. */
export function evaluateJudgeCase(
  payload: unknown,
  evaluateDecision: EvaluateDecision,
): ChallengeEvaluateOutput {
  const input = DecisionRequestInputSchema.parse(payload);
  const result = evaluateDecision(input);
  return ChallengeEvaluateOutputSchema.parse({
    case_id: input.requestId,
    decision: result.decision,
    reason_code: result.reasonCodes[0] ?? 'POLICY_EVALUATED',
    evidence_ids: [...result.policyVersionIds, ...result.evidenceVersionIds],
    missing_fields: result.missingFields,
    explanation: result.reasonSummary,
    simulated: true,
  });
}
