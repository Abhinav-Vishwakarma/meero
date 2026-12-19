import type { DecisionOutcome } from '@meero/contracts';
import type { PolicyEvaluationOutput } from '../policy/evaluator.js';
import type { RiskAssessmentOutput } from '../risk/evaluator.js';

export interface SynthesizedDecision {
  decision: DecisionOutcome;
  reasonCodes: string[];
  reasonSummary: string;
}

/**
 * Deterministic final decision synthesis.
 * Precedence:
 * 1. Equal-authority conflict -> escalate
 * 2. Verified policy violation -> reject
 * 3. Missing required evidence / unverified authority claim -> request_info
 * 4. Otherwise -> approve
 */
export function synthesizeDecision(params: {
  policyResult: PolicyEvaluationOutput;
  riskResult: RiskAssessmentOutput;
}): SynthesizedDecision {
  const { policyResult, riskResult } = params;

  if (riskResult.hasEqualAuthorityConflict) {
    return {
      decision: 'escalate',
      reasonCodes: ['CONFLICTING_AUTHORITATIVE_RECORDS'],
      reasonSummary:
        'Conflicting equal-authority evidence records were detected. Escalating for human review.',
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
