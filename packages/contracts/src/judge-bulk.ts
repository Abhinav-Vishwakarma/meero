import { z } from 'zod';
import { DecisionOutcomeSchema } from './decisions.js';
import { DecisionRequestInputSchema } from './decision-pipeline.js';
import { RECORD_SCHEMAS } from './records.js';

/**
 * Self-contained payload used by the authenticated judge workspace. Expected
 * values are test metadata only and are never forwarded to the evaluator.
 */
export const JudgeExpectedResultSchema = z
  .object({
    decision: DecisionOutcomeSchema.optional(),
    reasonCode: z.string().min(1).max(80).optional(),
    evidenceIds: z.array(z.string().min(1).max(120)).max(150).optional(),
  })
  .strict();

export const JudgeBulkCaseSchema = z
  .object({
    request: DecisionRequestInputSchema,
    expected: JudgeExpectedResultSchema.optional(),
  })
  .strict();

export const JudgeBulkPayloadSchema = z
  .object({
    cases: z.array(JudgeBulkCaseSchema).min(1).max(100),
  })
  .strict()
  .superRefine((payload, ctx) => {
    const seen = new Set<string>();
    payload.cases.forEach((item, index) => {
      const id = item.request.requestId;
      if (seen.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cases', index, 'request', 'requestId'],
          message: 'requestId must be unique within a bulk payload.',
        });
      }
      seen.add(id);
    });
  });

export const JudgeBulkJobStatusSchema = z.enum(['queued', 'processing', 'completed', 'failed']);
export const JudgeBulkCaseStatusSchema = z.enum(['queued', 'processing', 'completed', 'failed', 'timed_out']);

export const JudgeScenarioSchema = z.enum([
  'customer_refund',
  'expense_reimbursement',
  'vendor_payment_authorization',
  'employee_tenure_eligibility',
  'policy_exception_verification',
]);

export const JudgePromptConfigSchema = z
  .object({
    totalCases: z.number().int().min(1).max(100).default(100),
    distribution: z
      .object({
        approve: z.number().int().nonnegative().default(35),
        reject: z.number().int().nonnegative().default(35),
        request_info: z.number().int().nonnegative().default(15),
        escalate: z.number().int().nonnegative().default(15),
      })
      .strict(),
    scenarios: z.array(JudgeScenarioSchema).min(1).max(5),
    difficulty: z.enum(['basic', 'intermediate', 'advanced', 'mixed']).default('mixed'),
    pairedCaseCount: z.number().int().min(0).max(50).default(0),
  })
  .strict()
  .superRefine((value, ctx) => {
    const allocated = Object.values(value.distribution).reduce((sum, count) => sum + count, 0);
    if (allocated !== value.totalCases) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['distribution'],
        message: 'The expected-decision distribution must equal totalCases.',
      });
    }
    if (value.pairedCaseCount * 2 > value.totalCases) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pairedCaseCount'],
        message: 'Paired cases consume two cases each and cannot exceed totalCases.',
      });
    }
  });

function recordSchemaSummary(): string {
  return Object.values(RECORD_SCHEMAS)
    .map((schema) => `${schema.type}: ${schema.fields.map((field) => `${field.name}${field.required ? '' : '?'}`).join(', ')}`)
    .join('\n');
}

/** Deterministic prompt text; no model call occurs while constructing it. */
export function buildJudgeGenerationPrompt(config: unknown): string {
  const value = JudgePromptConfigSchema.parse(config);
  const requestShape = `{
  "cases": [{
    "request": { "requestId": "UUID", "organizationId": "UUID", "category": "string", "actionType": "string", "targetResource": "string", "money": { "amountMinor": 0, "currencyCode": "USD|INR|...ISO-4217" }, "requesterMessage": "string", "claims": [], "evidence": [], "policies": [], "exceptions": [], "evaluatedAt": "ISO-8601 UTC", "transactionDate": "ISO-8601 UTC?", "employeeJoiningDate": "ISO-8601 UTC?", "vendorBankVerified": true, "beneficiaryId": "string?", "exceptionRegisterStatus": "available|unavailable|conflicting?" },
    "expected": { "decision": "approve|reject|request_info|escalate", "reasonCode": "optional expected engine code" }
  }]
}`;
  return [
    'Return strictly one valid JSON object. Do not use Markdown fences or commentary.',
    `Create exactly ${value.totalCases} fully self-contained fictional Meero evaluation cases.`,
    `Expected decision distribution: approve ${value.distribution.approve}, reject ${value.distribution.reject}, request_info ${value.distribution.request_info}, escalate ${value.distribution.escalate}.`,
    `Allowed executable scenarios only: ${value.scenarios.join(', ')}. Difficulty: ${value.difficulty}.`,
    `Include ${value.pairedCaseCount} paired pairs: identical requesterMessage, but only authoritative evidence or register state changes the outcome.`,
    'All requestId, policyVersionId, evidence.versionId, and exception.id values must be unique UUIDs. Use ISO-8601 UTC timestamps and integer minor units only; never floats.',
    'evidence items accept exactly versionId, sourceType (system_ledger|signed_document|verified_upload|email|api|requester_claim), scanStatus (pending|verified|quarantined|rejected), label, and facts (amountMinor, currencyCode, approvedByRole, receiptPresent, referenceId, status). Requester claims are never authoritative.',
    'policies accept exactly policyVersionId, policyCode, category, status (draft|active|retired), effectiveFrom, optional effectiveTo, maxAmountMinor, currencyCode, requiresReceipt, requiredEvidenceTypes, optional maxDaysSinceTransaction, minEmploymentDays, requireVendorBankMatch. Only active and effective policies are enforced.',
    'exceptions accept exactly id, policyCode, maxAmountMinor, currencyCode, startsAt, expiresAt, revoked, optional beneficiaryId, scope (org|department|beneficiary). Use exceptionRegisterStatus to model unavailable or conflicting registers.',
    'Do not add documents, files, URLs, database records, unsupported policy fields, or invented evidence fields. Keep expected metadata separate from request; it will not be sent to the evaluator.',
    'Record-schema reference (not automatically loaded by the isolated evaluator):',
    recordSchemaSummary(),
    'Bulk wrapper schema:',
    requestShape,
  ].join('\n\n');
}

export type JudgeExpectedResult = z.infer<typeof JudgeExpectedResultSchema>;
export type JudgeBulkCase = z.infer<typeof JudgeBulkCaseSchema>;
export type JudgeBulkPayload = z.infer<typeof JudgeBulkPayloadSchema>;
export type JudgeBulkJobStatus = z.infer<typeof JudgeBulkJobStatusSchema>;
export type JudgeBulkCaseStatus = z.infer<typeof JudgeBulkCaseStatusSchema>;
export type JudgeScenario = z.infer<typeof JudgeScenarioSchema>;
export type JudgePromptConfig = z.infer<typeof JudgePromptConfigSchema>;
