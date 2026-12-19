import { PromptGuardResultSchema, type PromptGuardResult } from '@meero/contracts';

export interface PromptGuardConfig {
  enabled: boolean;
  modelName?: string;
  threshold?: number;
  transport?: (text: string) => Promise<{ injectionProbability: number; confidence: number }>;
}

const DEFAULT_PROMPT_GUARD_MODEL = 'meta-llama/llama-prompt-guard-2-86m';

/**
 * Optional Prompt Guard adapter for lightweight prompt-injection detection.
 * Always degrades gracefully without waiving deterministic policy evaluation.
 */
export function createPromptGuardAdapter(config: PromptGuardConfig) {
  const modelName = config.modelName ?? DEFAULT_PROMPT_GUARD_MODEL;
  const threshold = config.threshold ?? 0.7;

  return {
    async scan(untrustedText: string): Promise<PromptGuardResult> {
      if (!config.enabled || !config.transport) {
        return PromptGuardResultSchema.parse({
          modelName,
          flagged: false,
          injectionProbability: 0,
          confidence: 0,
          degradedFallback: true,
        });
      }

      try {
        const res = await config.transport(untrustedText);
        return PromptGuardResultSchema.parse({
          modelName,
          flagged: res.injectionProbability >= threshold,
          injectionProbability: res.injectionProbability,
          confidence: res.confidence,
          degradedFallback: false,
        });
      } catch {
        return PromptGuardResultSchema.parse({
          modelName,
          flagged: false,
          injectionProbability: 0,
          confidence: 0,
          degradedFallback: true,
        });
      }
    },
  };
}
