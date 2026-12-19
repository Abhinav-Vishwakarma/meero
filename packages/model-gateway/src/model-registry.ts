import { ModelSpecSchema, type ModelSpec } from '@meero/contracts';
import { z } from 'zod';

/**
 * Default generative priority chain:
 * 1. Gemini 3.5 Flash Lite
 * 2. Gemini 3.1 Flash Lite
 * 3. openai/gpt-oss-120b
 * 4. qwen/qwen3.8-27b
 * 5. openai/gpt-oss-20b
 */
export const DEFAULT_GENERATIVE_MODELS: readonly ModelSpec[] = [
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'gemini',
    role: 'generative',
    priority: 1,
    maxContextTokens: 1_000_000,
    supportsStructuredOutput: true,
    quotas: { rpm: 30, rpd: 1500, tpm: 1_000_000, tpd: 10_000_000 },
  },
  {
    id: 'gemini-3.1-flash-lite',
    provider: 'gemini',
    role: 'generative',
    priority: 2,
    maxContextTokens: 1_000_000,
    supportsStructuredOutput: true,
    quotas: { rpm: 30, rpd: 1500, tpm: 1_000_000, tpd: 10_000_000 },
  },
  {
    id: 'openai/gpt-oss-120b',
    provider: 'groq',
    role: 'generative',
    priority: 3,
    maxContextTokens: 131_072,
    supportsStructuredOutput: true,
    quotas: { rpm: 30, rpd: 1000, tpm: 200_000, tpd: 1_000_000 },
  },
  {
    id: 'qwen/qwen3.8-27b',
    provider: 'groq',
    role: 'generative',
    priority: 4,
    maxContextTokens: 131_072,
    supportsStructuredOutput: true,
    quotas: { rpm: 30, rpd: 1000, tpm: 200_000, tpd: 1_000_000 },
  },
  {
    id: 'openai/gpt-oss-20b',
    provider: 'groq',
    role: 'generative',
    priority: 5,
    maxContextTokens: 131_072,
    supportsStructuredOutput: true,
    quotas: { rpm: 30, rpd: 1000, tpm: 200_000, tpd: 1_000_000 },
  },
];

export const SPECIALIZED_MODELS = {
  decisions: 'gemini-decision-2',
  promptGuard: 'meta-llama/llama-prompt-guard-2-86m',
} as const;

export function loadModelRegistry(overrideJson?: string): ModelSpec[] {
  if (!overrideJson) {
    return [...DEFAULT_GENERATIVE_MODELS].sort((a, b) => a.priority - b.priority);
  }
  const parsed: unknown = JSON.parse(overrideJson);
  const models = z.array(ModelSpecSchema).min(1).parse(parsed);
  return [...models].sort((a, b) => a.priority - b.priority);
}
