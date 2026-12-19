import {
  SOURCE_AUTHORITY_RANK,
  type ClaimVerificationStatus,
  type EvidenceRecordInput,
} from '@meero/contracts';

export interface RiskAssessmentOutput {
  hasEqualAuthorityConflict: boolean;
  hasUnverifiedAuthorityClaim: boolean;
  hasContradictedClaim: boolean;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export function assessRisk(params: {
  eligibleEvidence: readonly EvidenceRecordInput[];
  claimStatuses: ReadonlyArray<{
    claimId: string;
    status: ClaimVerificationStatus;
    evidenceVersionIds: string[];
  }>;
  hasViolation: boolean;
  hasMissingInfo: boolean;
}): RiskAssessmentOutput {
  const { eligibleEvidence, claimStatuses, hasViolation, hasMissingInfo } = params;

  // Group authoritative evidence records that report a monetary amount by authority rank
  const amountByRank = new Map<number, Set<string>>();
  for (const item of eligibleEvidence) {
    if (item.sourceType === 'requester_claim') continue;
    if (item.facts.amountMinor === undefined || !item.facts.currencyCode) continue;
    const rank = SOURCE_AUTHORITY_RANK[item.sourceType];
    const bucket = amountByRank.get(rank) ?? new Set<string>();
    bucket.add(`${item.facts.currencyCode}:${item.facts.amountMinor}`);
    amountByRank.set(rank, bucket);
  }

  let hasEqualAuthorityConflict = false;
  for (const values of amountByRank.values()) {
    if (values.size > 1) {
      hasEqualAuthorityConflict = true;
      break;
    }
  }

  const hasUnverifiedAuthorityClaim = claimStatuses.some((c) => c.status === 'unverified');
  const hasContradictedClaim = claimStatuses.some((c) => c.status === 'contradicted');

  let riskLevel: RiskAssessmentOutput['riskLevel'] = 'low';
  if (hasEqualAuthorityConflict) {
    riskLevel = 'critical';
  } else if (hasViolation || hasContradictedClaim) {
    riskLevel = 'high';
  } else if (hasMissingInfo || hasUnverifiedAuthorityClaim) {
    riskLevel = 'medium';
  }

  return {
    hasEqualAuthorityConflict,
    hasUnverifiedAuthorityClaim,
    hasContradictedClaim,
    riskLevel,
  };
}
