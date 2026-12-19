import type { ActorContext } from '@meero/authorization';
import type { CacheClient } from '@meero/cache';
import type {
  AdvisoryDecisionSignals,
  DecisionEvaluationOutput,
  DecisionRequestInput,
} from '@meero/contracts';
import type { MeeroDatabase } from '@meero/database';
import type { RunEventHub } from '@meero/events';
import type { VerifiedClerkIdentity } from '@meero/identity';
import type { ConversationalResponder, EmbeddingsAdapter } from '@meero/model-gateway';
import type { Logger, MetricsCollector, ModelUsageRecord } from '@meero/observability';
import type { VectorStoreAdapter } from '@meero/vector-store';
import type { ManagedStorageService } from './lib/storage-service.js';

export interface ReadinessProbeResult {
  db: 'ok' | 'degraded';
  cache: 'ok' | 'degraded';
  qdrant?: 'ok' | 'degraded' | 'disabled';
}

export interface RateLimiter {
  check(key: string): Promise<{ allowed: boolean }>;
}

export interface ResolvedActorContext extends ActorContext {
  isDemoOrg: boolean;
  displayName?: string;
  email?: string;
  organizationName?: string;
}

export interface SemanticSignalsResult {
  signals: AdvisoryDecisionSignals | undefined;
  usage: ModelUsageRecord | undefined;
}

export interface AppDependencies {
  logger: Logger;
  metrics: MetricsCollector;
  eventHub: RunEventHub;
  enableSwagger: boolean;
  corsAllowedOrigins: readonly string[];
  rateLimiter: RateLimiter;
  verifyToken: (token: string) => Promise<VerifiedClerkIdentity>;
  resolveActor: (identity: VerifiedClerkIdentity) => Promise<ResolvedActorContext | null>;
  evaluateDecision: (
    input: DecisionRequestInput,
    advisorySignals?: AdvisoryDecisionSignals,
  ) => DecisionEvaluationOutput;
  evaluateSemanticSignals?: (context: string) => Promise<SemanticSignalsResult>;
  generatePolicyDraft?: (input: {
    title: string;
    category: string;
    sourceText: string;
  }) => Promise<{ contentMarkdown: string; rules: Record<string, unknown>; modelUsed: string }>;
  checkReadiness: () => Promise<ReadinessProbeResult>;
  db?: MeeroDatabase;
  cache?: CacheClient;
  storage?: ManagedStorageService;
  enableDemoWorkspace?: boolean;
  demoOrgSlug?: string;
  embeddings?: EmbeddingsAdapter;
  vectorStore?: VectorStoreAdapter;
  chatResponder?: ConversationalResponder;
  ragTopK?: number;
  ragMinSimilarity?: number;
}
