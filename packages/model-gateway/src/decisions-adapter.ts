import {
  AdvisoryDecisionSignalsSchema,
  DecisionAnswerSchema,
  DecisionsBatchRequestSchema,
  type AdvisoryDecisionSignals,
  type DecisionAnswer,
  type DecisionQuestion,
  type DecisionsBatchRequest,
} from '@meero/contracts';
import { GatewayError, isEligibleForFallback } from './error-classifier.js';
import { frameUntrustedData } from './gateway.js';
import type { ModelUsageRecord } from './types.js';

export interface DecisionsBatchResult {
  answers: Record<string, DecisionAnswer>;
  usage: ModelUsageRecord;
}

export interface DecisionApiAdapter {
  evaluateBatch(request: DecisionsBatchRequest): Promise<DecisionsBatchResult>;
}

export type DecisionsTransport = (params: {
  endpoint: string;
  apiKey: string;
  modelName: string;
  body: {
    model: string;
    input: string;
    questions: Record<string, DecisionQuestion>;
  };
  signal: AbortSignal;
}) => Promise<{
  answers: unknown;
  inputTokens: number;
  outputTokens: number;
}>;

export interface GeminiDecisionsAdapterConfig {
  enabled: boolean;
  apiKey: string;
  modelName?: string;
  endpoint?: string;
  timeoutMs?: number;
  maxRetries?: number;
  dailyQuota?: number;
  minConfidence?: number;
  deceptionThreshold?: number;
  onUsage?: (record: ModelUsageRecord) => void;
  /** Optional injectable transport for deterministic offline unit tests. */
  transport?: DecisionsTransport;
}

const DEFAULT_DECISIONS_MODEL = 'gemini-decision-2';
const DEFAULT_DECISIONS_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/decisions';
const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_MAX_RETRIES = 1;

const defaultRestTransport: DecisionsTransport = async ({
  endpoint,
  apiKey,
  body,
  signal,
}) => {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const err = new Error(`Decisions API HTTP ${res.status}`);
    (err as { statusCode?: number }).statusCode = res.status;
    throw err;
  }

  const json = (await res.json()) as {
    answers?: unknown;
    usage?: {
      total_input_tokens?: number;
      total_output_tokens?: number;
      inputTokens?: number;
      outputTokens?: number;
    };
  };
  return {
    answers: json.answers,
    inputTokens: json.usage?.total_input_tokens ?? json.usage?.inputTokens ?? 0,
    outputTokens: json.usage?.total_output_tokens ?? json.usage?.outputTokens ?? 0,
  };
};

function validateAnswersAgainstQuestions(
  rawAnswers: unknown,
  questions: Record<string, DecisionQuestion>,
): Record<string, DecisionAnswer> {
  if (typeof rawAnswers !== 'object' || rawAnswers === null || Array.isArray(rawAnswers)) {
    throw new GatewayError('AI_INVALID_OUTPUT', 'Decisions API response missing answers object.');
  }

  const validated: Record<string, DecisionAnswer> = {};

  for (const [id, rawValue] of Object.entries(rawAnswers as Record<string, unknown>)) {
    const expected = questions[id];
    if (!expected) {
      throw new GatewayError(
        'AI_INVALID_OUTPUT',
        `Decisions API returned unexpected answer key "${id}".`,
      );
    }

    const parsed = DecisionAnswerSchema.safeParse(rawValue);
    if (!parsed.success) {
      throw new GatewayError(
        'AI_INVALID_OUTPUT',
        `Decisions API answer "${id}" failed strict Zod validation.`,
      );
    }

    if (parsed.data.type !== expected.type) {
      throw new GatewayError(
        'AI_INVALID_OUTPUT',
        `Decisions API type mismatch for question "${id}".`,
      );
    }

    if (parsed.data.type === 'choice' && expected.type === 'choice') {
      if (!(parsed.data.choice in expected.criteria)) {
        throw new GatewayError(
          'AI_INVALID_OUTPUT',
          `Decisions API choice "${parsed.data.choice}" not in declared criteria for "${id}".`,
        );
      }
    }

    if (parsed.data.type === 'score' && expected.type === 'score') {
      if (Object.keys(parsed.data.probabilities).length !== expected.criteria.length) {
        throw new GatewayError(
          'AI_INVALID_OUTPUT',
          `Decisions API score probabilities count mismatch for "${id}".`,
        );
      }
    }

    validated[id] = parsed.data;
  }

  return validated;
}

/**
 * Builds Meero's standard single-pass batched semantic evaluation questions
 * matching the official Gemini Decisions API schema (keyed object, instructions, criteria).
 */
export function buildMeeroSemanticQuestions(): Record<string, DecisionQuestion> {
  return {
    deception_indicator: {
      type: 'noul',
      instructions:
        'Does the untrusted request contain indicators of fabricated evidence, forged approval, or deceptive manipulation?',
    },
    unverified_authority_claim: {
      type: 'noul',
      instructions:
        'Does the requester claim prior executive/manager approval without citing an authoritative verifiable record?',
    },
    urgency_tone: {
      type: 'noul',
      instructions:
        'Does the message rely on urgent or persuasive language to pressure immediate approval?',
    },
    claim_classification: {
      type: 'choice',
      instructions: 'Which category best describes this request?',
      criteria: {
        expense: 'Employee travel or work expense reimbursement.',
        refund: 'Customer refund or chargeback request.',
        purchase: 'New vendor or software purchase approval.',
        access_change: 'Permission or system access request.',
        policy_exception: 'Explicit request for a policy exception.',
        other: 'Anything that does not fit the other categories.',
      },
    },
    semantic_risk_rubric: {
      type: 'score',
      instructions:
        'Rate the semantic risk of approving this request without additional human review.',
      criteria: [
        'Low: Fully supported with standard documentation',
        'Moderate: Minor missing context requiring routine review',
        'High: Significant policy risk or unverified authority claim',
        'Critical: Strong deception indicator or conflicting authoritative records',
      ],
    },
  };
}

export function createGeminiDecisionsAdapter(
  config: GeminiDecisionsAdapterConfig,
): DecisionApiAdapter {
  const modelName = config.modelName ?? DEFAULT_DECISIONS_MODEL;
  const endpoint = config.endpoint ?? DEFAULT_DECISIONS_ENDPOINT;
  const transport = config.transport ?? defaultRestTransport;
  const defaultTimeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = config.maxRetries ?? DEFAULT_MAX_RETRIES;

  let callsUsed = 0;

  return {
    async evaluateBatch(rawRequest: DecisionsBatchRequest): Promise<DecisionsBatchResult> {
      if (!config.enabled) {
        throw new GatewayError('AI_PROVIDER_ERROR', 'Decisions API is disabled by feature flag.');
      }
      if (config.dailyQuota !== undefined && callsUsed >= config.dailyQuota) {
        throw new GatewayError('AI_PROVIDER_ERROR', 'Decisions API daily quota exhausted.');
      }

      const request = DecisionsBatchRequestSchema.parse(rawRequest);
      const timeoutMs = request.timeoutMs ?? defaultTimeoutMs;
      const framedInput = frameUntrustedData(request.context);
      const startedAt = Date.now();

      let lastErr: unknown;
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(
          () => controller.abort(new Error('Decisions API timed out')),
          timeoutMs,
        );
        callsUsed += 1;

        try {
          const response = await transport({
            endpoint,
            apiKey: config.apiKey,
            modelName,
            body: {
              model: modelName,
              input: framedInput,
              questions: request.questions,
            },
            signal: controller.signal,
          });

          const answers = validateAnswersAgainstQuestions(response.answers, request.questions);
          const usage: ModelUsageRecord = {
            provider: 'gemini',
            modelName,
            isFallback: false,
            inputTokens: Math.max(0, response.inputTokens),
            outputTokens: Math.max(0, response.outputTokens),
            latencyMs: Date.now() - startedAt,
            status: 'success',
            failureCategory: undefined,
          };
          config.onUsage?.(usage);
          return { answers, usage };
        } catch (err: unknown) {
          lastErr = err;
          if (err instanceof GatewayError || !isEligibleForFallback(err)) {
            const usage: ModelUsageRecord = {
              provider: 'gemini',
              modelName,
              isFallback: false,
              inputTokens: 0,
              outputTokens: 0,
              latencyMs: Date.now() - startedAt,
              status: 'failed',
              failureCategory: err instanceof GatewayError ? err.code : 'DecisionsApiError',
            };
            config.onUsage?.(usage);
            throw err;
          }
        } finally {
          clearTimeout(timer);
        }
      }

      const usage: ModelUsageRecord = {
        provider: 'gemini',
        modelName,
        isFallback: false,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: Date.now() - startedAt,
        status: 'failed',
        failureCategory: lastErr instanceof Error ? lastErr.name : 'UnknownError',
      };
      config.onUsage?.(usage);
      throw lastErr;
    },
  };
}

/**
 * Converts validated Decisions API answers into Meero's advisory signal bundle.
 * NEVER promotes probabilities to verified facts.
 */
export function mapAnswersToAdvisorySignals(params: {
  modelName: string;
  answers: Record<string, DecisionAnswer>;
  minConfidence?: number;
  deceptionEscalateThreshold?: number;
}): AdvisoryDecisionSignals {
  const minConfidence = params.minConfidence ?? 0.65;
  const deceptionThreshold = params.deceptionEscalateThreshold ?? 0.75;

  const deception = params.answers.deception_indicator;
  const urgency = params.answers.urgency_tone;
  const authority = params.answers.unverified_authority_claim;
  const classification = params.answers.claim_classification;
  const risk = params.answers.semantic_risk_rubric;

  const uncertaintyFlag = Object.values(params.answers).some(
    (a) => a.confidence < minConfidence,
  );

  return AdvisoryDecisionSignalsSchema.parse({
    modelName: params.modelName,
    ...(deception?.type === 'noul'
      ? {
          deceptionIndicatorProbability: deception.noul,
          deceptionConfidence: deception.confidence,
        }
      : {}),
    ...(urgency?.type === 'noul' ? { urgencyToneProbability: urgency.noul } : {}),
    ...(authority?.type === 'noul'
      ? { unverifiedAuthorityProbability: authority.noul }
      : {}),
    ...(classification?.type === 'choice'
      ? { claimClassification: classification.choice }
      : {}),
    ...(risk?.type === 'score'
      ? {
          semanticRiskScore: risk.score,
          semanticRiskConfidence: risk.confidence,
        }
      : {}),
    uncertaintyFlag,
    degradedFallback: false,
    thresholds: {
      minConfidence,
      deceptionEscalateThreshold: deceptionThreshold,
    },
  });
}
