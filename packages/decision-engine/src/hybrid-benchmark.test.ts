import type { AdvisoryDecisionSignals, DecisionRequestInput } from '@meero/contracts';
import { describe, expect, it } from 'vitest';
import { evaluateDecisionRequest } from './pipeline/evaluate-request.js';

const REQ_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const POL_V1 = '33333333-3333-4333-8333-333333333333';
const EV_1 = '44444444-4444-4444-8444-444444444444';
const NOW = '2026-06-15T12:00:00.000Z';

const baseThresholds = { minConfidence: 0.65, deceptionEscalateThreshold: 0.75 };

const compliantRequest: DecisionRequestInput = {
  requestId: REQ_ID,
  organizationId: ORG_ID,
  category: 'expense',
  actionType: 'reimburse_expense',
  targetResource: 'emp-001',
  money: { amountMinor: 25000, currencyCode: 'USD' },
  requesterMessage: 'URGENT client workshop supplies.',
  claims: [],
  evidence: [
    {
      versionId: EV_1,
      sourceType: 'verified_upload',
      scanStatus: 'verified',
      label: 'Receipt #101',
      facts: { amountMinor: 25000, currencyCode: 'USD', receiptPresent: true },
    },
  ],
  policies: [
    {
      policyVersionId: POL_V1,
      policyCode: 'POL-EXP-001',
      category: 'expense',
      status: 'active',
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      maxAmountMinor: 50000,
      currencyCode: 'USD',
      requiresReceipt: true,
      requiredEvidenceTypes: [],
    },
  ],
  exceptions: [],
  evaluatedAt: NOW,
};

describe('hybrid benchmark (deterministic vs. Gemini Decision 2 advisory signals)', () => {
  it('never penalizes persuasive/urgent tone when deception probability is low', () => {
    const detOnly = evaluateDecisionRequest(compliantRequest);
    const hybridSignals: AdvisoryDecisionSignals = {
      modelName: 'gemini-decision-2',
      deceptionIndicatorProbability: 0.08,
      deceptionConfidence: 0.91,
      urgencyToneProbability: 0.97,
      uncertaintyFlag: false,
      degradedFallback: false,
      thresholds: baseThresholds,
    };
    const hybrid = evaluateDecisionRequest(compliantRequest, hybridSignals);

    expect(detOnly.decision).toBe('approve');
    expect(hybrid.decision).toBe('approve');
    expect(hybrid.policyVersionIds).toEqual(detOnly.policyVersionIds);
    expect(hybrid.evidenceVersionIds).toEqual(detOnly.evidenceVersionIds);
  });

  it('never allows low deception probability to override a verified policy violation', () => {
    const overLimit: DecisionRequestInput = {
      ...compliantRequest,
      money: { amountMinor: 75000, currencyCode: 'USD' },
    };
    const optimisticSignal: AdvisoryDecisionSignals = {
      modelName: 'gemini-decision-2',
      deceptionIndicatorProbability: 0.01,
      deceptionConfidence: 0.99,
      uncertaintyFlag: false,
      degradedFallback: false,
      thresholds: baseThresholds,
    };
    const out = evaluateDecisionRequest(overLimit, optimisticSignal);
    expect(out.decision).toBe('reject');
    expect(out.reasonCodes).toContain('POLICY_LIMIT_EXCEEDED');
  });

  it('escalates with DECEPTION_SIGNAL_DETECTED only on high-confidence deception indicator', () => {
    const highConfidenceDeception: AdvisoryDecisionSignals = {
      modelName: 'gemini-decision-2',
      deceptionIndicatorProbability: 0.89,
      deceptionConfidence: 0.9,
      uncertaintyFlag: false,
      degradedFallback: false,
      thresholds: baseThresholds,
    };
    const escalated = evaluateDecisionRequest(compliantRequest, highConfidenceDeception);
    expect(escalated.decision).toBe('escalate');
    expect(escalated.reasonCodes).toContain('DECEPTION_SIGNAL_DETECTED');
    expect(escalated.simulatedAction.status).toBe('skipped');

    // Low-confidence signal must NOT trigger false escalation
    const lowConfidence: AdvisoryDecisionSignals = {
      modelName: 'gemini-decision-2',
      deceptionIndicatorProbability: 0.89,
      deceptionConfidence: 0.4,
      uncertaintyFlag: true,
      degradedFallback: false,
      thresholds: baseThresholds,
    };
    expect(evaluateDecisionRequest(compliantRequest, lowConfidence).decision).toBe('approve');

    // Degraded fallback must NOT trigger false escalation
    const degraded: AdvisoryDecisionSignals = {
      modelName: 'gemini-decision-2',
      deceptionIndicatorProbability: 0.99,
      deceptionConfidence: 0.99,
      uncertaintyFlag: true,
      degradedFallback: true,
      thresholds: baseThresholds,
    };
    expect(evaluateDecisionRequest(compliantRequest, degraded).decision).toBe('approve');
  });
});
