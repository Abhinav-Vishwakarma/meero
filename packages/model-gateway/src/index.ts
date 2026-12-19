export {
  createModelGateway,
  frameUntrustedData,
} from './gateway.js';

export {
  GatewayError,
  isEligibleForFallback,
} from './error-classifier.js';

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
