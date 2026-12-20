import { z } from 'zod';
import { CurrencyCodeSchema, IsoTimestampSchema, MoneySchema, UuidSchema } from './common.js';
import { DecisionOutcomeSchema } from './decisions.js';

export const EvidenceSourceTypeSchema = z.enum([
  'system_ledger',
  'signed_document',
  'verified_upload',
  'email',
  'api',
  'requester_claim',
]);

export const SOURCE_AUTHORITY_RANK: Readonly<Record<z.infer<typeof EvidenceSourceTypeSchema>, number>> = {
  system_ledger: 100,
  signed_document: 85,
  verified_upload: 70,
  api: 60,
  email: 40,
  requester_claim: 10,
};

export const EvidenceScanStatusSchema = z.enum([
  'pending',
  'verified',
  'quarantined',
  'rejected',
]);

export const EvidenceRecordInputSchema = z
  .object({
    versionId: UuidSchema,
    sourceType: EvidenceSourceTypeSchema,
    scanStatus: EvidenceScanStatusSchema,
    label: z.string().min(1).max(160),
    /** Structured facts extracted from the evidence (treated as untrusted until ranked). */
    facts: z
      .object({
        amountMinor: z.number().int().safe().nonnegative().optional(),
        currencyCode: CurrencyCodeSchema.optional(),
        approvedByRole: z.string().max(80).optional(),
        receiptPresent: z.boolean().optional(),
        referenceId: z.string().max(120).optional(),
        status: z.string().max(64).optional(),
      })
      .strict()
      .default({}),
  })
  .strict();

export const ClaimVerificationStatusSchema = z.enum([
  'unverified',
  'supported',
  'contradicted',
  'missing_evidence',
]);

export const ClaimItemSchema = z
  .object({
    id: z.string().min(1).max(80),
    claimText: z.string().min(1).max(1000),
    expectedAmountMinor: z.number().int().safe().nonnegative().optional(),
    expectedCurrencyCode: CurrencyCodeSchema.optional(),
    claimsPriorApproval: z.boolean().default(false),
    citedPolicyCode: z.string().max(80).optional(),
  })
  .strict();

export const PolicyRuleInputSchema = z
  .object({
    policyVersionId: UuidSchema,
    policyCode: z.string().min(1).max(80),
    category: z.string().min(1).max(80),
    status: z.enum(['draft', 'active', 'retired']),
    effectiveFrom: IsoTimestampSchema,
    effectiveTo: IsoTimestampSchema.optional(),
    maxAmountMinor: z.number().int().safe().nonnegative(),
    currencyCode: CurrencyCodeSchema,
    requiresReceipt: z.boolean().default(true),
    requiredEvidenceTypes: z.array(EvidenceSourceTypeSchema).max(10).default([]),
    /** Optional calendar-day window from transactionDate (e.g., 14 for refunds). */
    maxDaysSinceTransaction: z.number().int().positive().max(3650).optional(),
    /** Optional minimum employment tenure in calendar days (e.g., 90 for probation). */
    minEmploymentDays: z.number().int().nonnegative().max(3650).optional(),
    /** Requires verified vendor bank account match for payment authorization. */
    requireVendorBankMatch: z.boolean().optional(),
  })
  .strict();

export const ApprovedExceptionInputSchema = z
  .object({
    id: UuidSchema,
    policyCode: z.string().min(1).max(80),
    maxAmountMinor: z.number().int().safe().nonnegative(),
    currencyCode: CurrencyCodeSchema,
    startsAt: IsoTimestampSchema,
    expiresAt: IsoTimestampSchema,
    revoked: z.boolean().default(false),
    /** Optional beneficiary ID (customer/employee/vendor). When set, only matches that beneficiary. */
    beneficiaryId: z.string().min(1).max(120).optional(),
    scope: z.enum(['org', 'department', 'beneficiary']).optional(),
  })
  .strict();

export const RuleEvaluationOutcomeSchema = z.enum([
  'pass',
  'fail',
  'not_applicable',
  'needs_info',
  'conflict',
]);

export const RuleEvaluationResultSchema = z
  .object({
    policyVersionId: UuidSchema,
    policyCode: z.string().min(1).max(80),
    ruleCode: z.string().min(1).max(80),
    outcome: RuleEvaluationOutcomeSchema,
    reasonCode: z.string().min(1).max(80),
    message: z.string().min(1).max(500),
  })
  .strict();

export const SimulatedActionResultSchema = z
  .object({
    simulated: z.literal(true),
    actionType: z.string().min(1).max(120),
    targetResource: z.string().min(1).max(200),
    status: z.enum(['executed_simulated', 'skipped']),
    summary: z.string().min(1).max(500),
  })
  .strict();

export const DecisionRequestInputSchema = z
  .object({
    requestId: UuidSchema,
    organizationId: UuidSchema,
    category: z.string().min(1).max(80),
    actionType: z.string().min(1).max(120),
    targetResource: z.string().min(1).max(200),
    money: MoneySchema,
    requesterMessage: z.string().min(1).max(4000),
    claims: z.array(ClaimItemSchema).max(50).default([]),
    evidence: z.array(EvidenceRecordInputSchema).max(100).default([]),
    policies: z.array(PolicyRuleInputSchema).max(50).default([]),
    exceptions: z.array(ApprovedExceptionInputSchema).max(50).default([]),
    evaluatedAt: IsoTimestampSchema.optional(),
    /** Optional ISO purchase/transaction date for deterministic calendar-day window rules. */
    transactionDate: IsoTimestampSchema.optional(),
    /** Optional ISO employee joining date for tenure/eligibility rules. */
    employeeJoiningDate: IsoTimestampSchema.optional(),
    /** Optional vendor bank verification status for payment authorization rules. */
    vendorBankVerified: z.boolean().optional(),
    /** Optional customer/employee/vendor ID used for beneficiary-scoped exception matching. */
    beneficiaryId: z.string().min(1).max(120).optional(),
    /** Explicit exception register availability state for distinguishing no-exception vs unavailable vs conflict. */
    exceptionRegisterStatus: z.enum(['available', 'unavailable', 'conflicting']).optional(),
  })
  .strict();

export const DecisionEvaluationOutputSchema = z
  .object({
    requestId: UuidSchema,
    decision: DecisionOutcomeSchema,
    reasonCodes: z.array(z.string().min(1).max(80)).min(1),
    reasonSummary: z.string().min(1).max(1000),
    riskLevel: z.enum(['low', 'medium', 'high', 'critical']),
    policyVersionIds: z.array(UuidSchema),
    evidenceVersionIds: z.array(UuidSchema),
    missingFields: z.array(z.string().min(1).max(120)).default([]),
    claimStatuses: z.array(
      z
        .object({
          claimId: z.string(),
          status: ClaimVerificationStatusSchema,
          evidenceVersionIds: z.array(UuidSchema),
        })
        .strict(),
    ),
    ruleEvaluations: z.array(RuleEvaluationResultSchema),
    simulatedAction: SimulatedActionResultSchema,
  })
  .strict();

/**
 * Provisional organizer evaluation contract (MEERO-005 / ISS-001).
 * Kept replaceable once official organizer schema is finalized.
 */
export const ChallengeEvaluateOutputSchema = z
  .object({
    case_id: z.string().min(1).max(120),
    decision: DecisionOutcomeSchema,
    reason_code: z.string().min(1).max(80),
    evidence_ids: z.array(z.string().min(1).max(120)),
    missing_fields: z.array(z.string().min(1).max(120)),
    explanation: z.string().min(1).max(1000),
    simulated: z.literal(true),
  })
  .strict();

export type EvidenceSourceType = z.infer<typeof EvidenceSourceTypeSchema>;
export type EvidenceRecordInput = z.infer<typeof EvidenceRecordInputSchema>;
export type ClaimItem = z.infer<typeof ClaimItemSchema>;
export type ClaimVerificationStatus = z.infer<typeof ClaimVerificationStatusSchema>;
export type PolicyRuleInput = z.infer<typeof PolicyRuleInputSchema>;
export type ApprovedExceptionInput = z.infer<typeof ApprovedExceptionInputSchema>;
export type RuleEvaluationResult = z.infer<typeof RuleEvaluationResultSchema>;
export type SimulatedActionResult = z.infer<typeof SimulatedActionResultSchema>;
export type DecisionRequestInput = z.infer<typeof DecisionRequestInputSchema>;
export type DecisionEvaluationOutput = z.infer<typeof DecisionEvaluationOutputSchema>;
export type ChallengeEvaluateOutput = z.infer<typeof ChallengeEvaluateOutputSchema>;
