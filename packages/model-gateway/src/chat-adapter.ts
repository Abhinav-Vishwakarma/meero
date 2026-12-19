import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { generateText } from 'ai';
import { frameUntrustedData } from './gateway.js';
import type { ModelProviderId, ModelUsageRecord } from './types.js';

export interface ConversationalRequest {
  systemInstruction: string;
  userQuestion: string;
  retrievedContext?: string;
  conversationHistory?: ReadonlyArray<{ role: 'user' | 'assistant'; content: string }>;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ConversationalResult {
  text: string;
  provider: ModelProviderId;
  modelName: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  isFallback: boolean;
}

export interface ConversationalResponderConfig {
  geminiApiKey: string;
  groqApiKey: string;
  primaryModel?: string;
  fallbackModel?: string;
  onUsage?: (record: ModelUsageRecord) => void;
}

export interface ConversationalResponder {
  generateReply(req: ConversationalRequest): Promise<ConversationalResult>;
}

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_FALLBACK_MODEL = 'openai/gpt-oss-120b';

export function createConversationalResponder(
  config: ConversationalResponderConfig,
): ConversationalResponder {
  const candidates: Array<{ provider: ModelProviderId; modelName: string; isFallback: boolean }> = [
    {
      provider: 'gemini',
      modelName: config.primaryModel ?? DEFAULT_PRIMARY_MODEL,
      isFallback: false,
    },
    {
      provider: 'gemini',
      modelName: 'gemini-3.1-flash-lite',
      isFallback: true,
    },
    {
      provider: 'groq',
      modelName: config.fallbackModel ?? DEFAULT_FALLBACK_MODEL,
      isFallback: true,
    },
    {
      provider: 'groq',
      modelName: 'qwen/qwen3.8-27b',
      isFallback: true,
    },
  ];

  const google = createGoogleGenerativeAI({ apiKey: config.geminiApiKey });
  const groq = createGroq({ apiKey: config.groqApiKey });

  return {
    async generateReply(req: ConversationalRequest): Promise<ConversationalResult> {
      const timeoutMs = req.timeoutMs ?? 15_000;
      const maxTokens = req.maxTokens ?? 700;

      const historyBlock =
        req.conversationHistory && req.conversationHistory.length > 0
          ? req.conversationHistory
              .slice(-8)
              .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 600)}`)
              .join('\n')
          : '';

      const promptParts: string[] = [];
      if (historyBlock) {
        promptParts.push(`Recent conversation context:\n${frameUntrustedData(historyBlock)}`);
      }
      if (req.retrievedContext && req.retrievedContext.trim().length > 0) {
        promptParts.push(
          `Authorized company knowledge excerpts (cite title/section/page accurately):\n${frameUntrustedData(req.retrievedContext)}`,
        );
      }
      promptParts.push(`Current user message:\n${frameUntrustedData(req.userQuestion)}`);

      const prompt = promptParts.join('\n\n');
      let lastError: unknown;

      for (const candidate of candidates) {
        const started = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(new Error('Chat generation timeout')), timeoutMs);

        try {
          const model =
            candidate.provider === 'gemini'
              ? google(candidate.modelName)
              : groq(candidate.modelName);

          const res = await generateText({
            model,
            system: req.systemInstruction,
            prompt,
            maxTokens,
            abortSignal: controller.signal,
          });

          const latencyMs = Date.now() - started;
          const usage: ModelUsageRecord = {
            provider: candidate.provider,
            modelName: candidate.modelName,
            inputTokens: res.usage.promptTokens,
            outputTokens: res.usage.completionTokens,
            latencyMs,
            status: 'success',
            isFallback: candidate.isFallback,
            failureCategory: undefined,
          };
          config.onUsage?.(usage);

          return {
            text: res.text.trim(),
            provider: candidate.provider,
            modelName: candidate.modelName,
            inputTokens: res.usage.promptTokens,
            outputTokens: res.usage.completionTokens,
            latencyMs,
            isFallback: candidate.isFallback,
          };
        } catch (err: unknown) {
          lastError = err;
          config.onUsage?.({
            provider: candidate.provider,
            modelName: candidate.modelName,
            inputTokens: 0,
            outputTokens: 0,
            latencyMs: Date.now() - started,
            status: 'failed',
            isFallback: candidate.isFallback,
            failureCategory: 'provider_error',
          });
        } finally {
          clearTimeout(timer);
        }
      }

      throw lastError instanceof Error
        ? lastError
        : new Error('All generative models failed to produce a conversational response.');
    },
  };
}
