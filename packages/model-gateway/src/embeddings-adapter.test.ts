import { describe, expect, it } from 'vitest';
import { createGeminiEmbeddingsAdapter } from './embeddings-adapter.js';

describe('createGeminiEmbeddingsAdapter', () => {
  it('validates and returns exact 768-dimension embedding vector', async () => {
    const fakeVec = Array.from({ length: 768 }, (_, i) => i * 0.001);
    const adapter = createGeminiEmbeddingsAdapter({
      enabled: true,
      apiKey: 'test-key',
      dimensions: 768,
      transport: async () => ({
        status: 200,
        body: { embedding: { values: fakeVec } },
      }),
    });

    const out = await adapter.embedText('Expense policy threshold is $500');
    expect(out).toHaveLength(768);
    expect(out[1]).toBeCloseTo(0.001);
  });

  it('throws INVALID_OUTPUT when returned dimensions mismatch', async () => {
    const adapter = createGeminiEmbeddingsAdapter({
      enabled: true,
      apiKey: 'test-key',
      dimensions: 768,
      transport: async () => ({
        status: 200,
        body: { embedding: { values: [0.1, 0.2, 0.3] } },
      }),
    });

    await expect(adapter.embedText('Mismatch test')).rejects.toThrow(/768/);
  });

  it('handles batch embeddings cleanly', async () => {
    const fakeVec = Array.from({ length: 768 }, () => 0.5);
    const adapter = createGeminiEmbeddingsAdapter({
      enabled: true,
      apiKey: 'test-key',
      dimensions: 768,
      transport: async () => ({
        status: 200,
        body: { embeddings: [{ values: fakeVec }, { values: fakeVec }] },
      }),
    });

    const out = await adapter.embedBatch(['Chunk one', 'Chunk two']);
    expect(out).toHaveLength(2);
    expect(out[0]).toHaveLength(768);
  });
});
