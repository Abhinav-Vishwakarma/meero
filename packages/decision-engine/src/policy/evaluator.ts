import type {
  ApprovedExceptionInput,
  EvidenceRecordInput,
  Money,
  PolicyRuleInput,
  RuleEvaluationResult,
} from '@meero/contracts';

export interface PolicyEvaluationOutput {
  activePolicies: PolicyRuleInput[];
  ruleEvaluations: RuleEvaluationResult[];
  hasViolation: boolean;
  hasMissingInfo: boolean;
  appliedExceptionIds: string[];
}

export function evaluatePolicies(params: {
  category: string;
  money: Money;
  policies: readonly PolicyRuleInput[];
  exceptions: readonly ApprovedExceptionInput[];
  eligibleEvidence: readonly EvidenceRecordInput[];
  hasReceipt: boolean;
  now: Date;
}): PolicyEvaluationOutput {
  const { category, money, policies, exceptions, eligibleEvidence, hasReceipt, now } = params;

  // Resolve only active, effective-dated policies for this category
  const activePolicies = policies.filter((p) => {
    if (p.status !== 'active' || p.category !== category) {
      return false;
    }
    const effectiveFrom = new Date(p.effectiveFrom);
    if (effectiveFrom > now) {
      return false;
    }
    if (p.effectiveTo && new Date(p.effectiveTo) <= now) {
      return false;
    }
    return true;
  });

  const ruleEvaluations: RuleEvaluationResult[] = [];
  const appliedExceptionIds: string[] = [];
  let hasViolation = false;
  let hasMissingInfo = false;

  if (activePolicies.length === 0) {
    return {
      activePolicies: [],
      ruleEvaluations: [],
      hasViolation: false,
      hasMissingInfo: true,
      appliedExceptionIds: [],
    };
  }

  const amountMinor = BigInt(money.amountMinor);

  for (const policy of activePolicies) {
    // 1. Check required receipt / authoritative evidence
    if (policy.requiresReceipt && !hasReceipt) {
      hasMissingInfo = true;
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'REQUIRED_RECEIPT',
        outcome: 'needs_info',
        reasonCode: 'MISSING_REQUIRED_EVIDENCE',
        message: `Policy ${policy.policyCode} requires a verified receipt or authoritative record.`,
      });
    } else if (policy.requiresReceipt) {
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'REQUIRED_RECEIPT',
        outcome: 'pass',
        reasonCode: 'EVIDENCE_PRESENT',
        message: `Required supporting evidence verified for ${policy.policyCode}.`,
      });
    }

    // 2. Check explicit required evidence source types
    for (const reqType of policy.requiredEvidenceTypes) {
      const present = eligibleEvidence.some((e) => e.sourceType === reqType);
      if (!present) {
        hasMissingInfo = true;
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: `REQ_SOURCE_${reqType.toUpperCase()}`,
          outcome: 'needs_info',
          reasonCode: 'MISSING_REQUIRED_EVIDENCE',
          message: `Missing required evidence source type: ${reqType}.`,
        });
      }
    }

    // 3. Monetary limit check (exact integer minor units + exact currency match)
    if (policy.currencyCode !== money.currencyCode) {
      hasMissingInfo = true;
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'CURRENCY_MATCH',
        outcome: 'needs_info',
        reasonCode: 'CURRENCY_MISMATCH',
        message: `Policy ${policy.policyCode} is denominated in ${policy.currencyCode}, not ${money.currencyCode}.`,
      });
      continue;
    }

    const limitMinor = BigInt(policy.maxAmountMinor);
    if (amountMinor > limitMinor) {
      const validException = exceptions.find(
        (ex) =>
          !ex.revoked &&
          ex.policyCode === policy.policyCode &&
          ex.currencyCode === money.currencyCode &&
          new Date(ex.startsAt) <= now &&
          now < new Date(ex.expiresAt) &&
          amountMinor <= BigInt(ex.maxAmountMinor),
      );

      if (validException) {
        appliedExceptionIds.push(validException.id);
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'MONETARY_LIMIT',
          outcome: 'pass',
          reasonCode: 'APPROVED_EXCEPTION',
          message: `Amount exceeds base limit for ${policy.policyCode} but is covered by active approved exception.`,
        });
      } else {
        hasViolation = true;
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'MONETARY_LIMIT',
          outcome: 'fail',
          reasonCode: 'POLICY_LIMIT_EXCEEDED',
          message: `Amount exceeds policy ${policy.policyCode} maximum limit without an active exception.`,
        });
      }
    } else {
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'MONETARY_LIMIT',
        outcome: 'pass',
        reasonCode: 'WITHIN_POLICY_LIMIT',
        message: `Amount is within policy ${policy.policyCode} limit.`,
      });
    }
  }

  return {
    activePolicies,
    ruleEvaluations,
    hasViolation,
    hasMissingInfo,
    appliedExceptionIds,
  };
}
