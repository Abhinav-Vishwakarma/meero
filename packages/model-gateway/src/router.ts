import type { ModelHealthSnapshot, ModelSpec } from '@meero/contracts';
import type { z } from 'zod';
import { CircuitBreakerRegistry } from './circuit-breaker.js';
import { GatewayError, isEligibleForFallback } from './error-classifier.js';
import { frameUntrustedData } from './gateway.js';
import { DEFAULT_GENERATIVE_MODELS } from './model-registry.js';
import { InMemoryQuotaStore, type QuotaStore } from './quota-store.js';
import { parseRateLimitHeaders } from './rate-limit-headers.js';
import type { ModelUsageRecord, ProviderCallOutput } from './types.js';

export type ModelCallExecutor = (params: {
  model: ModelSpec;
  system: string;
  prompt: string;
  schema: z.ZodTypeAny;
  maxTokens: number;
  signal: AbortSignal;
}) => Promise<ProviderCallOutput & { headers?: Record<string, string | undefined> }>;

export interface MultiModelRouterConfig {
  models?: readonly ModelSpec[];
  quotaStore?: QuotaStore;
  circuitBreakerThreshold?: number;
  circuitBreakerCooldownMs?: number;
  defaultTimeoutMs?: number;
  defaultMaxOutputTokens?: number;
  executor: ModelCallExecutor;
  onUsage?: (record: ModelUsageRecord) => void;
}

export interface RoutedGenerationRequest<TSchema extends z.ZodTypeAny> {
  systemInstruction: string;
  untrustedData: string;
  schema: TSchema;
  estimatedInputTokens?: number;
  requireStructuredOutput?: boolean;
  timeoutMs?: number;
  maxOutputTokens?: number;
}

interface ModelStats {
  callsTotal: number;
  failuresTotal: number;
  fallbacksTotal: number;
  totalLatencyMs: number;
}

/**
 * Quota-aware, circuit-breaker-protected multi-model router.
 *
 * - Strictly selects models by priority order.
 * - Filters by structured-output capability and context window.
 * - Respects RPM/RPD/TPM/TPD quotas and Retry-After / Groq rate-limit headers.
 * - NEVER falls back on AI_INVALID_OUTPUT or policy/authorization denials.
 * - Throws ALL_MODELS_EXHAUSTED when every model is unavailable (never fabricates decisions).
 */
export function createMultiModelRouter(config: MultiModelRouterConfig) {
  const models = [...(config.models ?? DEFAULT_GENERATIVE_MODELS)].sort(
    (a, b) => a.priority - b.priority,
  );
  const quotaStore = config.quotaStore ?? new InMemoryQuotaStore();
  const breakers = new CircuitBreakerRegistry(
    config.circuitBreakerThreshold ?? 3,
    config.circuitBreakerCooldownMs ?? 30_000,
  );
  const stats = new Map<string, ModelStats>();

  const getStats = (id: string): ModelStats => {
    const existing = stats.get(id);
    if (existing) return existing;
    const fresh: ModelStats = {
      callsTotal: 0,
      failuresTotal: 0,
      fallbacksTotal: 0,
      totalLatencyMs: 0,
    };
    stats.set(id, fresh);
    return fresh;
  };

  return {
    async generateStructured<TSchema extends z.ZodTypeAny>(
      req: RoutedGenerationRequest<TSchema>,
    ): Promise<{ data: z.infer<TSchema>; model: ModelSpec; usage: ModelUsageRecord }> {
      const estTokens = req.estimatedInputTokens ?? 500;
      const requireStructured = req.requireStructuredOutput ?? true;
      const timeoutMs = req.timeoutMs ?? config.defaultTimeoutMs ?? 15_000;
      const maxTokens = req.maxOutputTokens ?? config.defaultMaxOutputTokens ?? 2048;
      const prompt = frameUntrustedData(req.untrustedData);

      let attempts = 0;

      for (const model of models) {
        if (requireStructured && !model.supportsStructuredOutput) continue;
        if (estTokens > model.maxContextTokens) continue;
        if (!breakers.canExecute(model.id)) continue;

        const acquired = await quotaStore.tryAcquire(model.id, model.quotas, estTokens);
        if (!acquired) continue;

        const isFallback = attempts > 0;
        attempts += 1;
        const st = getStats(model.id);
        st.callsTotal += 1;
        if (isFallback) st.fallbacksTotal += 1;

        const startedAt = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(new Error('Model call timed out')), timeoutMs);

        try {
          const out = await config.executor({
            model,
            system: req.systemInstruction,
            prompt,
            schema: req.schema,
            maxTokens,
            signal: controller.signal,
          });

          const parsed = req.schema.safeParse(out.rawObject);
          if (!parsed.success) {
            st.failuresTotal += 1;
            const usage: ModelUsageRecord = {
              provider: model.provider,
              modelName: model.id,
              isFallback,
              inputTokens: out.inputTokens,
              outputTokens: out.outputTokens,
              latencyMs: Date.now() - startedAt,
              status: 'failed',
              failureCategory: 'AI_INVALID_OUTPUT',
            };
            config.onUsage?.(usage);
            // NEVER fallback on schema/validation failure — fail closed.
            throw new GatewayError(
              'AI_INVALID_OUTPUT',
              `Model ${model.id} returned output failing strict Zod validation.`,
            );
          }

          const latencyMs = Date.now() - startedAt;
          st.totalLatencyMs += latencyMs;
          breakers.recordSuccess(model.id);
          await quotaStore.recordTokens(model.id, out.inputTokens + out.outputTokens);

          const usage: ModelUsageRecord = {
            provider: model.provider,
            modelName: model.id,
            isFallback,
            inputTokens: out.inputTokens,
            outputTokens: out.outputTokens,
            latencyMs,
            status: 'success',
            failureCategory: undefined,
          };
          config.onUsage?.(usage);
          return { data: parsed.data, model, usage };
        } catch (err: unknown) {
          if (err instanceof GatewayError) {
            throw err;
          }

          st.failuresTotal += 1;
          const headers = (err as { headers?: Record<string, string | undefined> }).headers;
          if (headers) {
            const rl = parseRateLimitHeaders(headers);
            if (rl.retryAfterMs !== undefined) {
              await quotaStore.setRetryAfter(model.id, rl.retryAfterMs);
            }
          }

          if (!isEligibleForFallback(err)) {
            const usage: ModelUsageRecord = {
              provider: model.provider,
              modelName: model.id,
              isFallback,
              inputTokens: 0,
              outputTokens: 0,
              latencyMs: Date.now() - startedAt,
              status: 'failed',
              failureCategory: err instanceof Error ? err.name : 'UnknownError',
            };
            config.onUsage?.(usage);
            throw err;
          }

          breakers.recordFailure(model.id);
          const usage: ModelUsageRecord = {
            provider: model.provider,
            modelName: model.id,
            isFallback,
            inputTokens: 0,
            outputTokens: 0,
            latencyMs: Date.now() - startedAt,
            status: 'failed',
            failureCategory: err instanceof Error ? err.name : 'EligibleProviderError',
          };
          config.onUsage?.(usage);
        } finally {
          clearTimeout(timer);
        }
      }

      throw new GatewayError(
        'ALL_MODELS_EXHAUSTED',
        'All configured AI models are exhausted, rate-limited, or unhealthy. No decision was fabricated.',
      );
    },

    async getHealthSnapshots(nowMs = Date.now()): Promise<ModelHealthSnapshot[]> {
      const snapshots: ModelHealthSnapshot[] = [];
      for (const model of models) {
        const circuitState = breakers.getState(model.id, nowMs);
        const remaining = await quotaStore.getRemaining(model.id, model.quotas, nowMs);
        const st = getStats(model.id);
        const available =
          circuitState !== 'open' &&
          remaining.rpm > 0 &&
          remaining.rpd > 0 &&
          (remaining.retryAfterUntilMs === undefined || remaining.retryAfterUntilMs <= nowMs);

        snapshots.push({
          modelId: model.id,
          provider: model.provider,
          priority: model.priority,
          circuitState,
          available,
          remainingRpm: remaining.rpm,
          remainingRpd: remaining.rpd,
          remainingTpm: remaining.tpm,
          remainingTpd: remaining.tpd,
          callsTotal: st.callsTotal,
          failuresTotal: st.failuresTotal,
          fallbacksTotal: st.fallbacksTotal,
          avgLatencyMs: st.callsTotal > 0 ? Math.round(st.totalLatencyMs / st.callsTotal) : 0,
          ...(remaining.retryAfterUntilMs !== undefined && remaining.retryAfterUntilMs > nowMs
            ? { retryAfterUntil: new Date(remaining.retryAfterUntilMs).toISOString() }
            : {}),
        });
      }
      return snapshots;
    },
  };
}
