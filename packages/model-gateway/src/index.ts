export {
  createModelGateway,
  frameUntrustedData,
} from './gateway.js';

export {
  GatewayError,
  isEligibleForFallback,
} from './error-classifier.js';

export {
  buildMeeroSemanticQuestions,
  createGeminiDecisionsAdapter,
  mapAnswersToAdvisorySignals,
  type DecisionApiAdapter,
  type DecisionsBatchResult,
  type DecisionsTransport,
  type GeminiDecisionsAdapterConfig,
} from './decisions-adapter.js';

export {
  DEFAULT_GENERATIVE_MODELS,
  SPECIALIZED_MODELS,
  loadModelRegistry,
} from './model-registry.js';

export {
  InMemoryQuotaStore,
  createRedisQuotaStore,
  type QuotaStore,
  type QuotaRemaining,
  type DistributedKvClient,
} from './quota-store.js';

export {
  parseRateLimitHeaders,
  type ParsedRateLimitInfo,
} from './rate-limit-headers.js';

export { CircuitBreakerRegistry } from './circuit-breaker.js';

export {
  createPromptGuardAdapter,
  type PromptGuardConfig,
} from './prompt-guard.js';

export {
  createMultiModelRouter,
  type ModelCallExecutor,
  type MultiModelRouterConfig,
  type RoutedGenerationRequest,
} from './router.js';

export {
  createGeminiEmbeddingsAdapter,
  type EmbeddingsAdapter,
  type EmbeddingsTransport,
  type EmbeddingsTransportResponse,
  type GeminiEmbeddingsAdapterConfig,
} from './embeddings-adapter.js';

export {
  createConversationalResponder,
  type ConversationalRequest,
  type ConversationalResult,
  type ConversationalResponder,
  type ConversationalResponderConfig,
} from './chat-adapter.js';

export type {
  ModelProviderId,
  ProviderModelConfig,
  ModelUsageRecord,
  StructuredGenerationRequest,
  StructuredGenerationResult,
  ProviderCallOutput,
  ProviderExecutor,
  ModelGatewayConfig,
} from './types.js';
