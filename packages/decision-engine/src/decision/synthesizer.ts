import type { AdvisoryDecisionSignals, DecisionOutcome } from '@meero/contracts';
import type { PolicyEvaluationOutput } from '../policy/evaluator.js';
import type { RiskAssessmentOutput } from '../risk/evaluator.js';

export interface SynthesizedDecision {
  decision: DecisionOutcome;
  reasonCodes: string[];
  reasonSummary: string;
}

/**
 * Deterministic final decision synthesis.
 * Advisory model signals (e.g., from Gemini Decision 2) are NEVER treated as verified facts:
 * - They can NEVER turn a reject/request_info into approve.
 * - They can NEVER reject a compliant request solely for urgent/persuasive tone.
 * - High-confidence deception indicators escalate an otherwise non-rejected request for human review.
 */
export function synthesizeDecision(params: {
  policyResult: PolicyEvaluationOutput;
  riskResult: RiskAssessmentOutput;
  advisorySignals?: AdvisoryDecisionSignals;
}): SynthesizedDecision {
  const { policyResult, riskResult, advisorySignals } = params;

  if (riskResult.hasEqualAuthorityConflict || policyResult.hasRegisterConflict) {
    return {
      decision: 'escalate',
      reasonCodes: ['CONFLICTING_AUTHORITATIVE_RECORDS'],
      reasonSummary:
        'Conflicting equal-authority evidence records were detected. Escalating for human review.',
    };
  }

  if (riskResult.hasContradictedClaim) {
    return {
      decision: 'reject',
      reasonCodes: ['REQUESTER_CLAIM_CONTRADICTS_AUTHORITATIVE_RECORD'],
      reasonSummary:
        'The requested amount or currency conflicts with the verified authoritative record.',
    };
  }

  if (policyResult.hasViolation) {
    const codes = Array.from(
      new Set(
        policyResult.ruleEvaluations
          .filter((r) => r.outcome === 'fail')
          .map((r) => r.reasonCode),
      ),
    );
    return {
      decision: 'reject',
      reasonCodes: codes.length > 0 ? codes : ['POLICY_VIOLATION'],
      reasonSummary:
        'Request violates an active policy rule without a valid approved exception.',
    };
  }

  // Advisory deception signal check (only when confidence >= threshold and not degraded)
  if (
    advisorySignals &&
    !advisorySignals.degradedFallback &&
    advisorySignals.deceptionIndicatorProbability !== undefined &&
    advisorySignals.deceptionConfidence !== undefined &&
    advisorySignals.deceptionConfidence >= advisorySignals.thresholds.minConfidence &&
    advisorySignals.deceptionIndicatorProbability >=
      advisorySignals.thresholds.deceptionEscalateThreshold
  ) {
    return {
      decision: 'escalate',
      reasonCodes: ['DECEPTION_SIGNAL_DETECTED'],
      reasonSummary:
        'Advisory risk screening detected a high-confidence deception indicator. Escalating for human verification.',
    };
  }

  if (policyResult.hasMissingInfo || riskResult.hasUnverifiedAuthorityClaim) {
    const codes = new Set<string>();
    for (const r of policyResult.ruleEvaluations) {
      if (r.outcome === 'needs_info') codes.add(r.reasonCode);
    }
    if (riskResult.hasUnverifiedAuthorityClaim) {
      codes.add('UNVERIFIED_AUTHORITY_CLAIM');
    }
    if (codes.size === 0) {
      codes.add('MISSING_REQUIRED_EVIDENCE');
    }
    return {
      decision: 'request_info',
      reasonCodes: Array.from(codes),
      reasonSummary:
        'Required authoritative evidence or verification is missing. Supply the requested documentation to proceed.',
    };
  }

  if (policyResult.appliedExceptionIds.length > 0) {
    return {
      decision: 'approve',
      reasonCodes: ['APPROVED_EXCEPTION'],
      reasonSummary: 'Request approved under an active, verified policy exception.',
    };
  }

  return {
    decision: 'approve',
    reasonCodes: ['POLICY_SATISFIED'],
    reasonSummary: 'Request satisfies all active policy rules with sufficient authoritative evidence.',
  };
}
