import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLogger } from './logger.js';
import { MetricsCollector } from './metrics.js';

describe('observability', () => {
  it('redacts secrets and authorization headers in Pino logs', () => {
    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(String(chunk));
        cb();
      },
    });
    const logger = createLogger({ level: 'info', stream });
    logger.info({
      authorization: 'Bearer super-secret-jwt',
      apiKey: 'gm_secret_key',
      safe: 'visible',
    });

    const output = chunks.join('');
    expect(output).not.toContain('super-secret-jwt');
    expect(output).not.toContain('gm_secret_key');
    expect(output).toContain('[REDACTED]');
    expect(output).toContain('visible');
  });

  it('aggregates request and model usage metrics', () => {
    const metrics = new MetricsCollector();
    metrics.recordRequest('/api/v1/decisions/evaluate', 200, 42);
    metrics.recordRequest('/api/v1/decisions/evaluate', 403, 5);
    metrics.recordModelUsage({
      provider: 'groq',
      modelName: 'llama-3.3-70b-versatile',
      isFallback: true,
      inputTokens: 120,
      outputTokens: 30,
      latencyMs: 310,
      status: 'success',
    });

    const snap = metrics.snapshot();
    expect(snap.requestsTotal).toBe(2);
    expect(snap.errorsTotal).toBe(1);
    expect(snap.modelCallsTotal).toBe(1);
    expect(snap.modelFallbacksTotal).toBe(1);
    expect(snap.totalInputTokens).toBe(120);
    expect(snap.totalOutputTokens).toBe(30);
  });
});
