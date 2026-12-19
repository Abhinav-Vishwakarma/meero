import { z } from 'zod';
import { GatewayError } from './error-classifier.js';
import type { ModelUsageRecord } from './types.js';

const EmbeddingResponseSchema = z.object({
  embedding: z.object({
    values: z.array(z.number().finite()).min(1),
  }),
});

const BatchEmbeddingResponseSchema = z.object({
  embeddings: z.array(
    z.object({
      values: z.array(z.number().finite()).min(1),
    }),
  ),
});

export interface EmbeddingsTransportResponse {
  status: number;
  body: unknown;
}

export type EmbeddingsTransport = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<EmbeddingsTransportResponse>;

export interface GeminiEmbeddingsAdapterConfig {
  enabled: boolean;
  apiKey: string;
  modelName?: string;
  dimensions?: number;
  timeoutMs?: number;
  endpointBase?: string;
  transport?: EmbeddingsTransport;
  onUsage?: (record: ModelUsageRecord) => void;
}

export interface EmbeddingsAdapter {
  readonly enabled: boolean;
  readonly modelName: string;
  readonly dimensions: number;
  embedText(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

const DEFAULT_MODEL = 'gemini-embedding-2';
const DEFAULT_DIMENSIONS = 768;
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function createGeminiEmbeddingsAdapter(
  config: GeminiEmbeddingsAdapterConfig,
): EmbeddingsAdapter {
  const modelName = config.modelName ?? DEFAULT_MODEL;
  const dimensions = config.dimensions ?? DEFAULT_DIMENSIONS;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const endpointBase = (config.endpointBase ?? DEFAULT_ENDPOINT_BASE).replace(/\/$/, '');

  const transport: EmbeddingsTransport =
    config.transport ??
    (async (url, init) => {
      const res = await fetch(url, init);
      const body: unknown = await res.json().catch(() => null);
      return { status: res.status, body };
    });

  const emitUsage = (latencyMs: number, status: 'success' | 'failed', inputChars: number) => {
    config.onUsage?.({
      provider: 'gemini',
      modelName,
      inputTokens: Math.ceil(inputChars / 4),
      outputTokens: 0,
      latencyMs,
      status,
      isFallback: false,
      failureCategory: status === 'failed' ? 'provider_error' : undefined,
    });
  };

  return {
    enabled: config.enabled,
    modelName,
    dimensions,

    async embedText(text: string): Promise<number[]> {
      if (!config.enabled) {
        throw new GatewayError('AI_PROVIDER_ERROR', 'Embeddings adapter is disabled.');
      }
      const trimmed = text.trim();
      if (!trimmed) {
        throw new GatewayError('AI_INVALID_OUTPUT', 'Cannot embed empty text.');
      }

      const url = `${endpointBase}/${encodeURIComponent(modelName)}:embedContent?key=${encodeURIComponent(config.apiKey)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('Embedding timeout')), timeoutMs);
      const started = Date.now();

      try {
        const res = await transport(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: `models/${modelName}`,
            content: { parts: [{ text: trimmed.slice(0, 8000) }] },
            outputDimensionality: dimensions,
          }),
          signal: controller.signal,
        });

        if (res.status === 429) {
          emitUsage(Date.now() - started, 'failed', trimmed.length);
          throw new GatewayError('AI_PROVIDER_ERROR', 'Embedding rate limit exceeded.');
        }
        if (res.status < 200 || res.status >= 300) {
          emitUsage(Date.now() - started, 'failed', trimmed.length);
          throw new GatewayError(
            'AI_PROVIDER_ERROR',
            `Embedding API returned HTTP ${res.status}.`,
          );
        }

        const parsed = EmbeddingResponseSchema.safeParse(res.body);
        if (!parsed.success || parsed.data.embedding.values.length !== dimensions) {
          emitUsage(Date.now() - started, 'failed', trimmed.length);
          throw new GatewayError(
            'AI_INVALID_OUTPUT',
            `Embedding response did not match expected ${dimensions} dimensions.`,
          );
        }

        emitUsage(Date.now() - started, 'success', trimmed.length);
        return parsed.data.embedding.values;
      } catch (err: unknown) {
        if (err instanceof GatewayError) throw err;
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        emitUsage(Date.now() - started, 'failed', trimmed.length);
        throw new GatewayError(
          isTimeout ? 'AI_TIMEOUT' : 'AI_PROVIDER_ERROR',
          err instanceof Error ? err.message : 'Embedding request failed.',
        );
      } finally {
        clearTimeout(timer);
      }
    },

    async embedBatch(texts: string[]): Promise<number[][]> {
      if (!config.enabled) {
        throw new GatewayError('AI_PROVIDER_ERROR', 'Embeddings adapter is disabled.');
      }
      if (texts.length === 0) return [];

      const url = `${endpointBase}/${encodeURIComponent(modelName)}:batchEmbedContents?key=${encodeURIComponent(config.apiKey)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('Batch embedding timeout')), timeoutMs * 2);
      const started = Date.now();
      const totalChars = texts.reduce((acc, t) => acc + t.length, 0);

      try {
        const res = await transport(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requests: texts.map((t) => ({
              model: `models/${modelName}`,
              content: { parts: [{ text: t.trim().slice(0, 8000) || ' ' }] },
              outputDimensionality: dimensions,
            })),
          }),
          signal: controller.signal,
        });

        if (res.status < 200 || res.status >= 300) {
          emitUsage(Date.now() - started, 'failed', totalChars);
          throw new GatewayError(
            'AI_PROVIDER_ERROR',
            `Batch embedding API returned HTTP ${res.status}.`,
          );
        }

        const parsed = BatchEmbeddingResponseSchema.safeParse(res.body);
        if (!parsed.success || parsed.data.embeddings.length !== texts.length) {
          emitUsage(Date.now() - started, 'failed', totalChars);
          throw new GatewayError('AI_INVALID_OUTPUT', 'Invalid batch embedding response.');
        }

        for (const emb of parsed.data.embeddings) {
          if (emb.values.length !== dimensions) {
            emitUsage(Date.now() - started, 'failed', totalChars);
            throw new GatewayError(
              'AI_INVALID_OUTPUT',
              `Expected ${dimensions}-dim embedding, got ${emb.values.length}.`,
            );
          }
        }

        emitUsage(Date.now() - started, 'success', totalChars);
        return parsed.data.embeddings.map((e) => e.values);
      } catch (err: unknown) {
        if (err instanceof GatewayError) throw err;
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        emitUsage(Date.now() - started, 'failed', totalChars);
        throw new GatewayError(
          isTimeout ? 'AI_TIMEOUT' : 'AI_PROVIDER_ERROR',
          err instanceof Error ? err.message : 'Batch embedding request failed.',
        );
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
