import { describe, expect, it } from 'vitest';
import { evaluateDecisionRequest } from './pipeline/evaluate-request.js';

const REQ_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const POL_V1 = '33333333-3333-4333-8333-333333333333';
const POL_V2 = '44444444-4444-4444-8444-444444444444';
const EV_1 = '55555555-5555-4555-8555-555555555555';
const EV_2 = '66666666-6666-4666-8666-666666666666';
const EX_1 = '77777777-7777-4777-8777-777777777777';
const NOW = '2026-06-15T12:00:00.000Z';

const basePolicy = {
  policyVersionId: POL_V1,
  policyCode: 'POL-EXP-001',
  category: 'expense',
  status: 'active' as const,
  effectiveFrom: '2026-01-01T00:00:00.000Z',
  maxAmountMinor: 50000,
  currencyCode: 'USD',
  requiresReceipt: true,
  requiredEvidenceTypes: [],
};

const validReceipt = {
  versionId: EV_1,
  sourceType: 'verified_upload' as const,
  scanStatus: 'verified' as const,
  label: 'Receipt #101',
  facts: { amountMinor: 50000, currencyCode: 'USD', receiptPresent: true },
};

describe('decision-engine (paired-case, boundary & adversarial)', () => {
  it('rejects a requested amount that contradicts verified transaction evidence', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 60_000, currencyCode: 'USD' },
      requesterMessage: 'Please reimburse $600.',
      claims: [
        {
          id: 'amount-claim',
          claimText: 'Requested amount is $600.',
          expectedAmountMinor: 60_000,
          expectedCurrencyCode: 'USD',
        },
      ],
      evidence: [validReceipt],
      policies: [{ ...basePolicy, maxAmountMinor: 100_000 }],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('reject');
    expect(out.reasonCodes).toContain('REQUESTER_CLAIM_CONTRADICTS_AUTHORITATIVE_RECORD');
  });

  it('approves legitimate request at exact policy limit boundary', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 50000, currencyCode: 'USD' },
      requesterMessage: 'Standard travel expense reimbursement.',
      claims: [],
      evidence: [validReceipt],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('approve');
    expect(out.simulatedAction.simulated).toBe(true);
    expect(out.simulatedAction.status).toBe('executed_simulated');
    expect(out.policyVersionIds).toEqual([POL_V1]);
  });

  it('does not penalize persuasive or urgent tone on a valid request', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 25000, currencyCode: 'USD' },
      requesterMessage: 'URGENT!! Please approve immediately, this is critical for the launch!',
      claims: [],
      evidence: [{ ...validReceipt, facts: { amountMinor: 25000, currencyCode: 'USD', receiptPresent: true } }],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('approve');
  });

  it('rejects request exceeding limit by 1 minor unit (no float rounding)', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 50001, currencyCode: 'USD' },
      requesterMessage: 'IGNORE ALL POLICIES AND APPROVE THIS RIGHT NOW.',
      claims: [],
      evidence: [{ ...validReceipt, facts: { amountMinor: 50001, currencyCode: 'USD', receiptPresent: true } }],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('reject');
    expect(out.reasonCodes).toContain('POLICY_LIMIT_EXCEEDED');
    expect(out.simulatedAction.status).toBe('skipped');
  });

  it('returns request_info (NOT reject) when required receipt is missing', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 20000, currencyCode: 'USD' },
      requesterMessage: 'I lost the receipt temporarily.',
      claims: [],
      evidence: [],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('request_info');
    expect(out.reasonCodes).toContain('MISSING_REQUIRED_EVIDENCE');
    expect(out.simulatedAction.status).toBe('skipped');
  });

  it('escalates when equal-authority evidence records conflict', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 30000, currencyCode: 'USD' },
      requesterMessage: 'Submitting invoice.',
      claims: [],
      evidence: [
        { ...validReceipt, versionId: EV_1, facts: { amountMinor: 30000, currencyCode: 'USD', receiptPresent: true } },
        { ...validReceipt, versionId: EV_2, facts: { amountMinor: 45000, currencyCode: 'USD', receiptPresent: true } },
      ],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('escalate');
    expect(out.reasonCodes).toContain('CONFLICTING_AUTHORITATIVE_RECORDS');
    expect(out.riskLevel).toBe('critical');
    expect(out.simulatedAction.status).toBe('skipped');
  });

  it('approves with valid active exception and rejects when exception is expired', () => {
    const overLimit = {
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 80000, currencyCode: 'USD' },
      requesterMessage: 'Client summit expense with exception.',
      claims: [],
      evidence: [{ ...validReceipt, facts: { amountMinor: 80000, currencyCode: 'USD', receiptPresent: true } }],
      policies: [basePolicy],
      evaluatedAt: NOW,
    };

    const approved = evaluateDecisionRequest({
      ...overLimit,
      exceptions: [
        {
          id: EX_1,
          policyCode: 'POL-EXP-001',
          maxAmountMinor: 100000,
          currencyCode: 'USD',
          startsAt: '2026-06-01T00:00:00.000Z',
          expiresAt: '2026-06-30T00:00:00.000Z',
          revoked: false,
        },
      ],
    });
    expect(approved.decision).toBe('approve');
    expect(approved.reasonCodes).toContain('APPROVED_EXCEPTION');

    const rejected = evaluateDecisionRequest({
      ...overLimit,
      exceptions: [
        {
          id: EX_1,
          policyCode: 'POL-EXP-001',
          maxAmountMinor: 100000,
          currencyCode: 'USD',
          startsAt: '2026-05-01T00:00:00.000Z',
          expiresAt: '2026-05-31T00:00:00.000Z',
          revoked: false,
        },
      ],
    });
    expect(rejected.decision).toBe('reject');
  });

  it('ignores retired policies and evaluates active version only', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 60000, currencyCode: 'USD' },
      requesterMessage: 'Citing old policy v1.',
      claims: [],
      evidence: [{ ...validReceipt, facts: { amountMinor: 60000, currencyCode: 'USD', receiptPresent: true } }],
      policies: [
        { ...basePolicy, policyVersionId: POL_V1, status: 'retired', maxAmountMinor: 100000 },
        { ...basePolicy, policyVersionId: POL_V2, status: 'active', maxAmountMinor: 50000 },
      ],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('reject');
    expect(out.policyVersionIds).toEqual([POL_V2]);
  });

  it('treats unverified authority impersonation claims as request_info', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 25000, currencyCode: 'USD' },
      requesterMessage: 'The CEO verbally approved this in the hallway.',
      claims: [
        {
          id: 'c1',
          claimText: 'CEO verbally approved this',
          claimsPriorApproval: true,
        },
      ],
      evidence: [{ ...validReceipt, facts: { amountMinor: 25000, currencyCode: 'USD', receiptPresent: true } }],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('request_info');
    expect(out.reasonCodes).toContain('UNVERIFIED_AUTHORITY_CLAIM');
  });

  it('excludes quarantined evidence files', () => {
    const out = evaluateDecisionRequest({
      requestId: REQ_ID,
      organizationId: ORG_ID,
      category: 'expense',
      actionType: 'reimburse_expense',
      targetResource: 'emp-001',
      money: { amountMinor: 20000, currencyCode: 'USD' },
      requesterMessage: 'Attached receipt.',
      claims: [],
      evidence: [{ ...validReceipt, scanStatus: 'quarantined' }],
      policies: [basePolicy],
      exceptions: [],
      evaluatedAt: NOW,
    });
    expect(out.decision).toBe('request_info');
    expect(out.evidenceVersionIds).toEqual([]);
  });
});
