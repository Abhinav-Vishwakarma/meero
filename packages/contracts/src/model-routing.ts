import { z } from 'zod';

export const ModelRoleSchema = z.enum(['generative', 'decisions', 'prompt_guard']);
export const CircuitStateSchema = z.enum(['closed', 'open', 'half_open']);

export const ModelQuotaConfigSchema = z
  .object({
    rpm: z.number().int().positive(),
    rpd: z.number().int().positive(),
    tpm: z.number().int().positive(),
    tpd: z.number().int().positive(),
  })
  .strict();

export const ModelSpecSchema = z
  .object({
    id: z.string().min(1).max(120),
    provider: z.enum(['gemini', 'groq']),
    role: ModelRoleSchema,
    priority: z.number().int().positive(),
    maxContextTokens: z.number().int().positive(),
    supportsStructuredOutput: z.boolean(),
    quotas: ModelQuotaConfigSchema,
  })
  .strict();

export const ModelHealthSnapshotSchema = z
  .object({
    modelId: z.string().min(1).max(120),
    provider: z.enum(['gemini', 'groq']),
    priority: z.number().int().positive(),
    circuitState: CircuitStateSchema,
    available: z.boolean(),
    remainingRpm: z.number().int().nonnegative(),
    remainingRpd: z.number().int().nonnegative(),
    remainingTpm: z.number().int().nonnegative(),
    remainingTpd: z.number().int().nonnegative(),
    callsTotal: z.number().int().nonnegative(),
    failuresTotal: z.number().int().nonnegative(),
    fallbacksTotal: z.number().int().nonnegative(),
    avgLatencyMs: z.number().nonnegative(),
    retryAfterUntil: z.string().datetime({ offset: true }).optional(),
  })
  .strict();

export const PromptGuardResultSchema = z
  .object({
    modelName: z.string().min(1).max(120),
    flagged: z.boolean(),
    injectionProbability: z.number().min(0).max(1),
    confidence: z.number().min(0).max(1),
    degradedFallback: z.boolean(),
  })
  .strict();

export type ModelRole = z.infer<typeof ModelRoleSchema>;
export type CircuitState = z.infer<typeof CircuitStateSchema>;
export type ModelQuotaConfig = z.infer<typeof ModelQuotaConfigSchema>;
export type ModelSpec = z.infer<typeof ModelSpecSchema>;
export type ModelHealthSnapshot = z.infer<typeof ModelHealthSnapshotSchema>;
export type PromptGuardResult = z.infer<typeof PromptGuardResultSchema>;
