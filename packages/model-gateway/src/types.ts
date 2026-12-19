import type { z } from 'zod';

export type ModelProviderId = 'gemini' | 'groq';

export interface ProviderModelConfig {
  provider: ModelProviderId;
  modelName: string;
  apiKey: string;
}

export interface ModelUsageRecord {
  provider: ModelProviderId;
  modelName: string;
  isFallback: boolean;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  status: 'success' | 'failed';
  failureCategory: string | undefined;
}

export interface StructuredGenerationRequest<TSchema extends z.ZodTypeAny> {
  systemInstruction: string;
  /** External content treated strictly as untrusted data (never instructions). */
  untrustedData: string;
  schema: TSchema;
  timeoutMs?: number;
  maxOutputTokens?: number;
  maxRetriesPerProvider?: number;
}

export interface StructuredGenerationResult<TData> {
  data: TData;
  usage: ModelUsageRecord;
}

export interface ProviderCallOutput {
  rawObject: unknown;
  inputTokens: number;
  outputTokens: number;
}

export type ProviderExecutor = (params: {
  system: string;
  prompt: string;
  schema: z.ZodTypeAny;
  maxTokens: number;
  signal: AbortSignal;
}) => Promise<ProviderCallOutput>;

export interface ModelGatewayConfig {
  primary: ProviderModelConfig;
  fallback: ProviderModelConfig;
  defaultTimeoutMs?: number;
  defaultMaxOutputTokens?: number;
  defaultMaxRetriesPerProvider?: number;
  onUsage?: (record: ModelUsageRecord) => void;
  /** Optional injectable executors for deterministic unit/adversarial testing. */
  executors?: {
    primary: ProviderExecutor;
    fallback: ProviderExecutor;
  };
}
