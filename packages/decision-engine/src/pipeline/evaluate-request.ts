import {
  DecisionEvaluationOutputSchema,
  DecisionRequestInputSchema,
  type AdvisoryDecisionSignals,
  type DecisionEvaluationOutput,
  type DecisionRequestInput,
} from '@meero/contracts';
import { synthesizeDecision } from '../decision/synthesizer.js';
import { evaluateEvidenceAndClaims } from '../evidence/evaluator.js';
import { evaluatePolicies } from '../policy/evaluator.js';
import { assessRisk } from '../risk/evaluator.js';
import { simulateAction } from '../simulator/action-simulator.js';

/**
 * Pure, deterministic end-to-end decision evaluation pipeline.
 * Runs with zero DB, Auth, Redis, or LLM dependencies.
 * Optionally accepts advisory signals from Gemini Decision 2 without ever surrendering final authority.
 */
export function evaluateDecisionRequest(
  rawInput: DecisionRequestInput,
  advisorySignals?: AdvisoryDecisionSignals,
): DecisionEvaluationOutput {
  const input = DecisionRequestInputSchema.parse(rawInput);
  const now = input.evaluatedAt ? new Date(input.evaluatedAt) : new Date();

  const evidenceResult = evaluateEvidenceAndClaims(input.evidence, input.claims);
  const policyResult = evaluatePolicies({
    category: input.category,
    money: input.money,
    policies: input.policies,
    exceptions: input.exceptions,
    eligibleEvidence: evidenceResult.eligible,
    hasReceipt: evidenceResult.hasReceipt,
    now,
    ...(input.transactionDate ? { transactionDate: input.transactionDate } : {}),
    ...(input.employeeJoiningDate ? { employeeJoiningDate: input.employeeJoiningDate } : {}),
    ...(input.vendorBankVerified !== undefined
      ? { vendorBankVerified: input.vendorBankVerified }
      : {}),
    ...(input.beneficiaryId ? { beneficiaryId: input.beneficiaryId } : {}),
    ...(input.exceptionRegisterStatus
      ? { exceptionRegisterStatus: input.exceptionRegisterStatus }
      : {}),
  });
  const riskResult = assessRisk({
    eligibleEvidence: evidenceResult.eligible,
    claimStatuses: evidenceResult.claimStatuses,
    hasViolation: policyResult.hasViolation,
    hasMissingInfo: policyResult.hasMissingInfo,
  });
  const synthesized = synthesizeDecision({
    policyResult,
    riskResult,
    ...(advisorySignals ? { advisorySignals } : {}),
  });
  const simulatedAction = simulateAction({
    decision: synthesized.decision,
    actionType: input.actionType,
    targetResource: input.targetResource,
  });

  return DecisionEvaluationOutputSchema.parse({
    requestId: input.requestId,
    decision: synthesized.decision,
    reasonCodes: synthesized.reasonCodes,
    reasonSummary: synthesized.reasonSummary,
    riskLevel: riskResult.riskLevel,
    policyVersionIds: policyResult.activePolicies.map((p) => p.policyVersionId),
    evidenceVersionIds: evidenceResult.eligible.map((e) => e.versionId),
    missingFields: policyResult.missingFields,
    claimStatuses: evidenceResult.claimStatuses,
    ruleEvaluations: policyResult.ruleEvaluations,
    simulatedAction,
  });
}
