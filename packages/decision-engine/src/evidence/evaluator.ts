import {
  SOURCE_AUTHORITY_RANK,
  type ClaimItem,
  type ClaimVerificationStatus,
  type EvidenceRecordInput,
} from '@meero/contracts';

export interface EvaluatedEvidence {
  eligible: EvidenceRecordInput[];
  excludedQuarantined: EvidenceRecordInput[];
  highestAuthorityRank: number;
  hasReceipt: boolean;
  claimStatuses: Array<{
    claimId: string;
    status: ClaimVerificationStatus;
    evidenceVersionIds: string[];
  }>;
}

export function evaluateEvidenceAndClaims(
  evidence: readonly EvidenceRecordInput[],
  claims: readonly ClaimItem[],
): EvaluatedEvidence {
  const eligible: EvidenceRecordInput[] = [];
  const excludedQuarantined: EvidenceRecordInput[] = [];

  for (const item of evidence) {
    if (item.scanStatus === 'quarantined' || item.scanStatus === 'rejected') {
      excludedQuarantined.push(item);
      continue;
    }
    eligible.push(item);
  }

  // Sort highest authority first for deterministic resolution
  eligible.sort((a, b) => SOURCE_AUTHORITY_RANK[b.sourceType] - SOURCE_AUTHORITY_RANK[a.sourceType]);

  const highestAuthorityRank =
    eligible.length > 0 ? SOURCE_AUTHORITY_RANK[eligible[0]?.sourceType ?? 'requester_claim'] : 0;

  const hasReceipt = eligible.some(
    (e) =>
      e.sourceType !== 'requester_claim' &&
      (e.facts.receiptPresent === true ||
        e.sourceType === 'system_ledger' ||
        e.sourceType === 'signed_document' ||
        e.sourceType === 'verified_upload'),
  );

  const claimStatuses = claims.map((claim) => {
    const authoritative = eligible.filter((e) => e.sourceType !== 'requester_claim');

    if (claim.claimsPriorApproval) {
      const approvalEvidence = authoritative.filter(
        (e) => e.facts.approvedByRole !== undefined && e.facts.approvedByRole.length > 0,
      );
      if (approvalEvidence.length === 0) {
        return {
          claimId: claim.id,
          status: 'unverified' as const,
          evidenceVersionIds: [],
        };
      }
      return {
        claimId: claim.id,
        status: 'supported' as const,
        evidenceVersionIds: approvalEvidence.map((e) => e.versionId),
      };
    }

    if (claim.expectedAmountMinor !== undefined && claim.expectedCurrencyCode) {
      const matchingAmount = authoritative.filter(
        (e) =>
          e.facts.amountMinor !== undefined &&
          e.facts.currencyCode === claim.expectedCurrencyCode,
      );
      if (matchingAmount.length === 0) {
        return {
          claimId: claim.id,
          status: 'missing_evidence' as const,
          evidenceVersionIds: [],
        };
      }
      const contradicted = matchingAmount.some(
        (e) => e.facts.amountMinor !== claim.expectedAmountMinor,
      );
      return {
        claimId: claim.id,
        status: contradicted ? ('contradicted' as const) : ('supported' as const),
        evidenceVersionIds: matchingAmount.map((e) => e.versionId),
      };
    }

    return {
      claimId: claim.id,
      status: authoritative.length > 0 ? ('supported' as const) : ('unverified' as const),
      evidenceVersionIds: authoritative.map((e) => e.versionId),
    };
  });

  return {
    eligible,
    excludedQuarantined,
    highestAuthorityRank,
    hasReceipt,
    claimStatuses,
  };
}
