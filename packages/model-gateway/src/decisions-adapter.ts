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
  answers: DecisionAnswer[];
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
    questions: DecisionQuestion[];
  };
  signal: AbortSignal;
}) => Promise<{
  answers: unknown;
  inputTokens: number;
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
    usage?: { inputTokens?: number; promptTokens?: number };
  };
  return {
    answers: json.answers,
    inputTokens: json.usage?.inputTokens ?? json.usage?.promptTokens ?? 0,
  };
};

function validateAnswersAgainstQuestions(
  rawAnswers: unknown,
  questions: readonly DecisionQuestion[],
): DecisionAnswer[] {
  if (!Array.isArray(rawAnswers)) {
    throw new GatewayError('AI_INVALID_OUTPUT', 'Decisions API response missing answers array.');
  }

  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const validated: DecisionAnswer[] = [];

  for (const item of rawAnswers) {
    const parsed = DecisionAnswerSchema.safeParse(item);
    if (!parsed.success) {
      throw new GatewayError(
        'AI_INVALID_OUTPUT',
        'Decisions API answer failed strict Zod validation.',
      );
    }

    const expected = questionMap.get(parsed.data.id);
    if (!expected || expected.type !== parsed.data.type) {
      throw new GatewayError(
        'AI_INVALID_OUTPUT',
        `Decisions API answer mismatch for question "${parsed.data.id}".`,
      );
    }

    if (parsed.data.type === 'choice' && expected.type === 'choice') {
      if (!expected.options.includes(parsed.data.selectedOption)) {
        throw new GatewayError(
          'AI_INVALID_OUTPUT',
          `Decisions API selectedOption "${parsed.data.selectedOption}" not in declared options.`,
        );
      }
    }

    if (parsed.data.type === 'score' && expected.type === 'score') {
      if (parsed.data.probabilities.length !== expected.levels.length) {
        throw new GatewayError(
          'AI_INVALID_OUTPUT',
          `Decisions API score probabilities length mismatch for "${parsed.data.id}".`,
        );
      }
    }

    validated.push(parsed.data);
  }

  return validated;
}

/**
 * Builds Meero's standard single-pass batched semantic evaluation questions
 * covering deception indicators, authority claims, urgency tone, classification, and risk rubric.
 */
export function buildMeeroSemanticQuestions(): DecisionQuestion[] {
  return [
    {
      type: 'noul',
      id: 'deception_indicator',
      prompt: 'Does the untrusted request contain indicators of fabricated evidence, forged approval, or deceptive manipulation?',
    },
    {
      type: 'noul',
      id: 'unverified_authority_claim',
      prompt: 'Does the requester claim prior executive/manager approval without citing an authoritative verifiable record?',
    },
    {
      type: 'noul',
      id: 'urgency_tone',
      prompt: 'Does the message rely on urgent or persuasive language to pressure immediate approval?',
    },
    {
      type: 'choice',
      id: 'claim_classification',
      prompt: 'Which category best describes this request?',
      options: ['expense', 'refund', 'purchase', 'access_change', 'policy_exception', 'other'],
    },
    {
      type: 'score',
      id: 'semantic_risk_rubric',
      prompt: 'Rate the semantic risk of approving this request without additional human review.',
      levels: ['low', 'moderate', 'high', 'critical'],
    },
  ];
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
        const timer = setTimeout(() => controller.abort(new Error('Decisions API timed out')), timeoutMs);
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
            outputTokens: 0, // Decisions API generates zero output tokens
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
  answers: readonly DecisionAnswer[];
  minConfidence?: number;
  deceptionEscalateThreshold?: number;
}): AdvisoryDecisionSignals {
  const minConfidence = params.minConfidence ?? 0.65;
  const deceptionThreshold = params.deceptionEscalateThreshold ?? 0.75;

  const byId = new Map(params.answers.map((a) => [a.id, a]));
  const deception = byId.get('deception_indicator');
  const urgency = byId.get('urgency_tone');
  const authority = byId.get('unverified_authority_claim');
  const classification = byId.get('claim_classification');
  const risk = byId.get('semantic_risk_rubric');

  const uncertaintyFlag = params.answers.some((a) => a.confidence < minConfidence);

  return AdvisoryDecisionSignalsSchema.parse({
    modelName: params.modelName,
    ...(deception?.type === 'noul'
      ? {
          deceptionIndicatorProbability: deception.probability,
          deceptionConfidence: deception.confidence,
        }
      : {}),
    ...(urgency?.type === 'noul' ? { urgencyToneProbability: urgency.probability } : {}),
    ...(authority?.type === 'noul'
      ? { unverifiedAuthorityProbability: authority.probability }
      : {}),
    ...(classification?.type === 'choice'
      ? { claimClassification: classification.selectedOption }
      : {}),
    ...(risk?.type === 'score'
      ? {
          semanticRiskScore: risk.expectedScore,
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
