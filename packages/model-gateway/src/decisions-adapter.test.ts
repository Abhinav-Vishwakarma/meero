import { describe, expect, it } from 'vitest';
import {
  buildMeeroSemanticQuestions,
  createGeminiDecisionsAdapter,
  mapAnswersToAdvisorySignals,
} from './decisions-adapter.js';
import { GatewayError } from './error-classifier.js';

describe('Gemini Decisions API adapter (official keyed schema)', () => {
  it('batches noul, choice, and score questions as a keyed object with instructions and criteria', async () => {
    let seenInput = '';
    const usageLog: Array<{ modelName: string; outputTokens: number; status: string }> = [];

    const adapter = createGeminiDecisionsAdapter({
      enabled: true,
      apiKey: 'dummy-key',
      onUsage: (u) =>
        usageLog.push({ modelName: u.modelName, outputTokens: u.outputTokens, status: u.status }),
      transport: async ({ body }) => {
        seenInput = body.input;
        expect(Array.isArray(body.questions)).toBe(false);
        expect(body.questions.deception_indicator?.type).toBe('noul');
        return {
          inputTokens: 320,
          outputTokens: 0,
          answers: {
            deception_indicator: { type: 'noul', noul: 0.94, confidence: 0.94 },
            unverified_authority_claim: { type: 'noul', noul: 0.89, confidence: 0.89 },
            urgency_tone: { type: 'noul', noul: 0.42, confidence: 0.78 },
            claim_classification: {
              type: 'choice',
              choice: 'refund',
              probabilities: {
                expense: 0.01,
                refund: 0.78,
                purchase: 0.01,
                access_change: 0.01,
                policy_exception: 0.13,
                other: 0.06,
              },
              confidence: 0.78,
            },
            semantic_risk_rubric: {
              type: 'score',
              score: 2.14,
              probabilities: { '0': 0.01, '1': 0.03, '2': 0.79, '3': 0.17 },
              legend: {
                '0': 'Low',
                '1': 'Moderate',
                '2': 'High',
                '3': 'Critical',
              },
              confidence: 0.8,
            },
          },
        };
      },
    });

    const result = await adapter.evaluateBatch({
      context: 'Customer claims a manager verbally approved a $250 refund.',
      questions: buildMeeroSemanticQuestions(),
    });

    expect(seenInput).toContain('<untrusted_data>');
    expect(result.usage.outputTokens).toBe(0);
    expect(usageLog).toEqual([
      { modelName: 'gemini-decision-2', outputTokens: 0, status: 'success' },
    ]);

    const signals = mapAnswersToAdvisorySignals({
      modelName: result.usage.modelName,
      answers: result.answers,
    });
    expect(signals.deceptionIndicatorProbability).toBe(0.94);
    expect(signals.claimClassification).toBe('refund');
    expect(signals.semanticRiskScore).toBe(2.14);
    expect(signals.uncertaintyFlag).toBe(false);
  });

  it('rejects unknown choice options strictly', async () => {
    const adapter = createGeminiDecisionsAdapter({
      enabled: true,
      apiKey: 'dummy-key',
      maxRetries: 0,
      transport: async () => ({
        inputTokens: 50,
        outputTokens: 0,
        answers: {
          claim_classification: {
            type: 'choice',
            choice: 'invented_option',
            probabilities: { invented_option: 1 },
            confidence: 0.9,
          },
        },
      }),
    });

    await expect(
      adapter.evaluateBatch({
        context: 'test',
        questions: {
          claim_classification: {
            type: 'choice',
            instructions: 'Classify',
            criteria: {
              expense: 'Expense reimbursement.',
              refund: 'Refund request.',
            },
          },
        },
      }),
    ).rejects.toBeInstanceOf(GatewayError);
  });

  it('enforces feature flag and daily quota guard', async () => {
    const disabled = createGeminiDecisionsAdapter({
      enabled: false,
      apiKey: 'dummy-key',
    });
    await expect(
      disabled.evaluateBatch({
        context: 'test',
        questions: { q1: { type: 'noul', instructions: 'Check?' } },
      }),
    ).rejects.toBeInstanceOf(GatewayError);

    const quotaLimited = createGeminiDecisionsAdapter({
      enabled: true,
      apiKey: 'dummy-key',
      dailyQuota: 1,
      maxRetries: 0,
      transport: async () => ({
        inputTokens: 10,
        outputTokens: 0,
        answers: { q1: { type: 'noul', noul: 0.1, confidence: 0.9 } },
      }),
    });

    await quotaLimited.evaluateBatch({
      context: 'first',
      questions: { q1: { type: 'noul', instructions: 'Check?' } },
    });
    await expect(
      quotaLimited.evaluateBatch({
        context: 'second',
        questions: { q1: { type: 'noul', instructions: 'Check?' } },
      }),
    ).rejects.toThrow(/quota/i);
  });
});
